import "server-only";
import dns from "node:dns";
import http from "node:http";
import https from "node:https";
import zlib from "node:zlib";
import { createHash } from "node:crypto";
import type { LookupFunction } from "node:net";
import { checkPublicUrl, isPrivateAddress } from "./url-guard";
import { BOT_NAME, isAllowedByRobots } from "./robots";
import { htmlToText } from "./html-text";

/**
 * Reads one public web page politely and safely:
 *   * only public addresses: every DNS answer is checked inside the connection itself,
 *     so a name can't switch to a private address between the check and the request;
 *   * robots.txt is honoured; no cookies, no logins, no CAPTCHA solving;
 *   * at most 5 redirects, 15 s, 3 MB; HTML and plain text only.
 */

export const USER_AGENT = `Mozilla/5.0 (compatible; ${BOT_NAME}/0.1)`;
const TIMEOUT_MS = 15_000;
const MAX_BYTES = 3 * 1024 * 1024;
const MAX_REDIRECTS = 5;
/** About 50k tokens. Longer pages are cut and the candidate says so. */
export const MAX_TEXT_CHARS = 200_000;

export class PageFetchError extends Error {}
class BlockedAddressError extends PageFetchError {}

const safeLookup: LookupFunction = (hostname, options, callback) => {
  dns.lookup(hostname, { ...options, all: true }, (err, addresses) => {
    if (err) return callback(err, "", 4);
    const list = addresses as dns.LookupAddress[];
    const bad = list.find((a) => isPrivateAddress(a.address));
    if (!list.length || bad) {
      return callback(Object.assign(new Error("Blocked: not a public address"), { code: "EBLOCKED" }), "", 4);
    }
    if ((options as { all?: boolean }).all) return (callback as unknown as (e: null, a: dns.LookupAddress[]) => void)(null, list);
    callback(null, list[0]!.address, list[0]!.family);
  });
};

type RawResponse = { status: number; headers: http.IncomingHttpHeaders; body: Buffer; url: URL };

function requestOnce(url: URL, accept: string, maxBytes: number): Promise<RawResponse> {
  const lib = url.protocol === "https:" ? https : http;
  return new Promise((resolve, reject) => {
    const req = lib.request(
      url,
      {
        method: "GET",
        lookup: safeLookup,
        timeout: TIMEOUT_MS,
        headers: { "user-agent": USER_AGENT, accept, "accept-encoding": "gzip, deflate, br", "accept-language": "en, fr;q=0.8" },
      },
      (res) => {
        const status = res.statusCode ?? 0;
        if (status >= 300 && status < 400) {
          res.resume();
          return resolve({ status, headers: res.headers, body: Buffer.alloc(0), url });
        }
        const enc = String(res.headers["content-encoding"] ?? "").toLowerCase();
        const stream =
          enc === "gzip" ? res.pipe(zlib.createGunzip())
          : enc === "deflate" ? res.pipe(zlib.createInflate())
          : enc === "br" ? res.pipe(zlib.createBrotliDecompress())
          : res;
        const chunks: Buffer[] = [];
        let size = 0;
        stream.on("data", (c: Buffer) => {
          size += c.length;
          if (size > maxBytes) {
            req.destroy();
            reject(new PageFetchError("The page is too large to read (over 3 MB)."));
            return;
          }
          chunks.push(c);
        });
        stream.on("end", () => resolve({ status, headers: res.headers, body: Buffer.concat(chunks), url }));
        stream.on("error", () => reject(new PageFetchError("The page could not be decoded.")));
      },
    );
    req.on("timeout", () => req.destroy(new PageFetchError("The site took too long to answer.")));
    req.on("error", (e: NodeJS.ErrnoException) => {
      if (e instanceof PageFetchError) return reject(e);
      if (e.code === "EBLOCKED") return reject(new BlockedAddressError("That address is not a public website."));
      if (e.code === "ENOTFOUND") return reject(new PageFetchError("That website name doesn't exist."));
      reject(new PageFetchError("Could not reach the website."));
    });
    req.end();
  });
}

async function getFollowing(start: URL, accept: string, maxBytes = MAX_BYTES): Promise<RawResponse> {
  let url = start;
  for (let i = 0; i <= MAX_REDIRECTS; i++) {
    const res = await requestOnce(url, accept, maxBytes);
    if (res.status < 300 || res.status >= 400) return res;
    const location = res.headers.location;
    if (!location) return res;
    const next = checkPublicUrl(new URL(location, url).href);
    if (!next.ok) throw new PageFetchError(`The page redirects somewhere we can't read: ${next.reason}`);
    url = next.url;
  }
  throw new PageFetchError("The page redirects too many times.");
}

const robotsCache = new Map<string, { at: number; txt: string | null }>();

async function robotsAllows(url: URL): Promise<boolean> {
  const origin = url.origin;
  const cached = robotsCache.get(origin);
  let txt: string | null;
  if (cached && Date.now() - cached.at < 60 * 60 * 1000) txt = cached.txt;
  else {
    try {
      const res = await getFollowing(new URL("/robots.txt", origin), "text/plain", 512 * 1024);
      // RFC 9309: 4xx means no rules; 5xx or unreachable means "assume disallowed".
      txt = res.status >= 200 && res.status < 300 ? res.body.toString("utf8") : res.status >= 400 && res.status < 500 ? "" : null;
    } catch (e) {
      if (e instanceof BlockedAddressError) throw e;
      txt = null;
    }
    robotsCache.set(origin, { at: Date.now(), txt });
  }
  if (txt === null) return false;
  return isAllowedByRobots(txt, url.pathname + url.search);
}

export type FetchedPage = {
  url: string;
  finalUrl: string;
  status: number;
  title: string | null;
  text: string;
  truncated: boolean;
  /** sha256 of the readable text (not the raw HTML, which changes on every load). */
  contentHash: string;
};

export async function fetchPage(rawUrl: string): Promise<FetchedPage> {
  const check = checkPublicUrl(rawUrl);
  if (!check.ok) throw new PageFetchError(check.reason);
  if (!(await robotsAllows(check.url))) {
    throw new PageFetchError("This website asks robots not to read this page (robots.txt), so we won't. Copy the details by hand instead.");
  }

  const res = await getFollowing(check.url, "text/html, text/plain;q=0.9");
  if (res.status === 401 || res.status === 403) throw new PageFetchError("The site refused access to this page. We don't get around logins or blocks: copy the details by hand.");
  if (res.status === 404 || res.status === 410) throw new PageFetchError("The page was not found (it may have moved).");
  if (res.status === 429) throw new PageFetchError("The site asked us to slow down. Try again later.");
  if (res.status < 200 || res.status >= 300) throw new PageFetchError(`The site answered with an error (${res.status}).`);

  const type = String(res.headers["content-type"] ?? "").toLowerCase();
  if (type && !type.includes("text/html") && !type.includes("text/plain") && !type.includes("application/xhtml")) {
    throw new PageFetchError(type.includes("pdf") ? "This is a PDF. Reading PDFs is not supported yet." : "This link is not a web page.");
  }
  const charset = type.match(/charset=([\w-]+)/)?.[1] ?? "utf-8";
  let raw: string;
  try {
    raw = new TextDecoder(charset).decode(res.body);
  } catch {
    raw = res.body.toString("utf8");
  }

  const { title, text: full } = type.includes("text/plain") ? { title: null, text: raw.trim() } : htmlToText(raw, res.url.href);
  if (full.length < 40) throw new PageFetchError("The page has almost no readable text (it may need JavaScript). Copy the details by hand.");
  const truncated = full.length > MAX_TEXT_CHARS;
  const text = truncated ? full.slice(0, MAX_TEXT_CHARS) : full;

  return {
    url: check.url.href,
    finalUrl: res.url.href,
    status: res.status,
    title: title?.slice(0, 300) ?? null,
    text,
    truncated,
    contentHash: createHash("sha256").update(full).digest("hex"),
  };
}

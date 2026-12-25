/**
 * Checks that a link is safe for our server to fetch: a public http(s) site,
 * never our own machine or a private network (SSRF protection).
 * Pure: the DNS lookup happens in fetch-page.ts, which calls isPrivateAddress on every result.
 */

export type UrlCheck = { ok: true; url: URL } | { ok: false; reason: string };

const BLOCKED_HOST_SUFFIXES = [".localhost", ".local", ".internal", ".lan", ".home", ".corp", ".intranet", ".arpa"];

export function checkPublicUrl(raw: string): UrlCheck {
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    return { ok: false, reason: "That doesn't look like a full link. Start it with https://" };
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return { ok: false, reason: "Only http and https links can be read." };
  if (url.username || url.password) return { ok: false, reason: "Links with a username or password can't be read." };
  if (url.port && url.port !== "80" && url.port !== "443") return { ok: false, reason: "Only standard web ports can be read." };

  const host = url.hostname.toLowerCase().replace(/\.$/, "");
  if (!host) return { ok: false, reason: "The link has no website name." };
  if (host === "localhost" || BLOCKED_HOST_SUFFIXES.some((s) => host.endsWith(s))) {
    return { ok: false, reason: "That address is not a public website." };
  }
  const bare = host.startsWith("[") ? host.slice(1, -1) : host;
  if (isIpLiteral(bare)) {
    if (isPrivateAddress(bare)) return { ok: false, reason: "That address is not a public website." };
  } else if (!host.includes(".")) {
    return { ok: false, reason: "That address is not a public website." };
  }
  url.hash = "";
  return { ok: true, url };
}

export function isIpLiteral(host: string): boolean {
  return /^\d{1,3}(\.\d{1,3}){3}$/.test(host) || host.includes(":");
}

function ipv4ToInt(ip: string): number | null {
  const parts = ip.split(".").map(Number);
  if (parts.length !== 4 || parts.some((p) => !Number.isInteger(p) || p < 0 || p > 255)) return null;
  return ((parts[0]! << 24) >>> 0) + (parts[1]! << 16) + (parts[2]! << 8) + parts[3]!;
}

const V4_BLOCKS: [string, number][] = [
  ["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8], ["169.254.0.0", 16],
  ["172.16.0.0", 12], ["192.0.0.0", 24], ["192.0.2.0", 24], ["192.168.0.0", 16], ["198.18.0.0", 15],
  ["198.51.100.0", 24], ["203.0.113.0", 24], ["224.0.0.0", 4], ["240.0.0.0", 4],
];

/** True for loopback, private, link-local, carrier-grade NAT, documentation, multicast and reserved ranges. */
export function isPrivateAddress(ip: string): boolean {
  const v4 = ipv4ToInt(ip);
  if (v4 !== null) {
    return V4_BLOCKS.some(([base, bits]) => {
      const mask = bits === 0 ? 0 : (~0 << (32 - bits)) >>> 0;
      return ((v4 & mask) >>> 0) === ((ipv4ToInt(base)! & mask) >>> 0);
    });
  }
  const v6 = ip.toLowerCase();
  if (!v6.includes(":")) return true; // not an IP we understand: treat as unsafe
  // IPv4-mapped (::ffff:a.b.c.d) and its hex form (::ffff:7f00:1).
  const mapped = v6.match(/^(?:0*:)*:?ffff:(\d{1,3}(?:\.\d{1,3}){3})$/);
  if (mapped) return isPrivateAddress(mapped[1]!);
  const mappedHex = v6.match(/^(?:0*:)*:?ffff:([0-9a-f]{1,4}):([0-9a-f]{1,4})$/);
  if (mappedHex) {
    const hi = parseInt(mappedHex[1]!, 16), lo = parseInt(mappedHex[2]!, 16);
    return isPrivateAddress(`${hi >> 8}.${hi & 255}.${lo >> 8}.${lo & 255}`);
  }
  if (v6 === "::" || v6 === "::1" || /^0*(:0*)*:0*1$/.test(v6)) return true;
  const first = parseInt(v6.split(":")[0] || "0", 16);
  if ((first & 0xfe00) === 0xfc00) return true; // fc00::/7 unique local
  if ((first & 0xffc0) === 0xfe80) return true; // fe80::/10 link-local
  if ((first & 0xff00) === 0xff00) return true; // multicast
  if (v6.startsWith("64:ff9b:") || v6.startsWith("2001:db8:") || v6.startsWith("2001:0db8:")) return true;
  return false;
}

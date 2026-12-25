/**
 * Turns an HTML page into readable plain text for the AI and for quote checks.
 * Drops scripts, styles and hidden chrome; keeps headings, paragraphs, list items and
 * table cells on their own lines; keeps link targets as "text <https://…>" so apply links survive.
 */

const ENTITIES: Record<string, string> = {
  amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", ndash: "–", mdash: "—",
  hellip: "…", lsquo: "‘", rsquo: "’", ldquo: "“", rdquo: "”", bull: "•", middot: "·",
  copy: "©", reg: "®", trade: "™", euro: "€", pound: "£", cent: "¢", deg: "°", times: "×",
};

export function decodeEntities(s: string): string {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, code: string) => {
    if (code[0] === "#") {
      const n = code[1]?.toLowerCase() === "x" ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
      return Number.isFinite(n) && n > 0 && n < 0x110000 ? String.fromCodePoint(n) : m;
    }
    return ENTITIES[code.toLowerCase()] ?? m;
  });
}

const BLOCK_TAGS = "p|div|section|article|header|footer|main|aside|nav|h[1-6]|li|ul|ol|dl|dt|dd|tr|table|thead|tbody|blockquote|pre|br|hr|form|fieldset|figure|figcaption|details|summary";

export function htmlToText(html: string, baseUrl?: string): { title: string | null; text: string } {
  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const title = titleMatch ? decodeEntities(titleMatch[1]!.replace(/<[^>]+>/g, "")).replace(/\s+/g, " ").trim() || null : null;

  let s = html
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<(script|style|noscript|template|svg|canvas|iframe|object|head)\b[\s\S]*?<\/\1\s*>/gi, " ");

  // Links: keep the target next to the text.
  s = s.replace(/<a\b([^>]*)>([\s\S]*?)<\/a\s*>/gi, (_m, attrs: string, inner: string) => {
    const href = attrs.match(/\bhref\s*=\s*("([^"]*)"|'([^']*)'|([^\s>]+))/i);
    const raw = href ? decodeEntities(href[2] ?? href[3] ?? href[4] ?? "") : "";
    let abs: string | null = null;
    try {
      const u = new URL(raw, baseUrl);
      if (u.protocol === "http:" || u.protocol === "https:" || u.protocol === "mailto:") abs = u.href;
    } catch { /* ignore bad links */ }
    const label = inner.replace(/<[^>]+>/g, " ");
    // Private-use markers so the tag stripper below leaves the link alone.
    return abs && !raw.startsWith("#") ? ` ${label} \uE000${abs}\uE001 ` : ` ${label} `;
  });

  s = s
    .replace(new RegExp(`<\\/?(?:${BLOCK_TAGS})\\b[^>]*>`, "gi"), "\n")
    .replace(/<\/?(?:td|th)\b[^>]*>/gi, " | ")
    .replace(/<[^>]+>/g, " ");

  const text = decodeEntities(s)
    .replace(/\uE000/g, "<")
    .replace(/\uE001/g, ">")
    .split("\n")
    .map((line) => line.replace(/[ \t\u00a0]+/g, " ").replace(/\|(\s*\|)+/g, "|").replace(/^[\s|]+|[\s|]+$/g, "").trim())
    .filter(Boolean)
    .join("\n");

  return { title, text };
}

/** Lowercase, straight quotes, single spaces: used to check that a quote really appears on the page. */
export function normalizeForMatch(s: string): string {
  return s
    .toLowerCase()
    .replace(/[‘’‚′]/g, "'")
    .replace(/[“”„″]/g, '"')
    .replace(/[–—−]/g, "-")
    .replace(/\s+/g, " ")
    .trim();
}

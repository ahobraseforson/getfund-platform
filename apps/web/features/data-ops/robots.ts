/**
 * Minimal robots.txt reader. We honour a site's wishes: if it disallows our bot (or all bots)
 * from a path, we don't read that page. Supports User-agent groups, Allow/Disallow,
 * "*" wildcards and "$" end anchors, longest match wins (RFC 9309).
 */

export const BOT_NAME = "TheVentureNetworkBot";

type Rule = { allow: boolean; pattern: string };

function parseGroups(txt: string): { agents: string[]; rules: Rule[] }[] {
  const groups: { agents: string[]; rules: Rule[] }[] = [];
  let current: { agents: string[]; rules: Rule[] } | null = null;
  let lastWasAgent = false;
  for (const rawLine of txt.split(/\r?\n/)) {
    const line = rawLine.replace(/#.*/, "").trim();
    const m = line.match(/^([a-z-]+)\s*:\s*(.*)$/i);
    if (!m) continue;
    const key = m[1]!.toLowerCase();
    const value = m[2]!.trim();
    if (key === "user-agent") {
      if (!current || !lastWasAgent) {
        current = { agents: [], rules: [] };
        groups.push(current);
      }
      current.agents.push(value.toLowerCase());
      lastWasAgent = true;
    } else if ((key === "allow" || key === "disallow") && current) {
      lastWasAgent = false;
      if (value === "" && key === "disallow") continue; // "Disallow:" with nothing means allow all
      current.rules.push({ allow: key === "allow", pattern: value });
    } else {
      lastWasAgent = false;
    }
  }
  return groups;
}

function matches(pattern: string, path: string): boolean {
  const anchored = pattern.endsWith("$");
  const body = anchored ? pattern.slice(0, -1) : pattern;
  const re = new RegExp("^" + body.split("*").map((s) => s.replace(/[.+?^${}()|[\]\\]/g, "\\$&")).join(".*") + (anchored ? "$" : ""));
  return re.test(path);
}

/** pathWithQuery is e.g. "/programs/2027?x=1". */
export function isAllowedByRobots(robotsTxt: string, pathWithQuery: string, bot = BOT_NAME): boolean {
  const groups = parseGroups(robotsTxt);
  const name = bot.toLowerCase();
  const mine = groups.filter((g) => g.agents.some((a) => a !== "*" && name.includes(a)));
  const chosen = mine.length ? mine : groups.filter((g) => g.agents.includes("*"));
  const rules = chosen.flatMap((g) => g.rules);

  let best: Rule | null = null;
  for (const rule of rules) {
    if (!matches(rule.pattern, pathWithQuery)) continue;
    const len = rule.pattern.replace(/\$$/, "").length;
    const bestLen = best ? best.pattern.replace(/\$$/, "").length : -1;
    if (len > bestLen || (len === bestLen && rule.allow)) best = rule;
  }
  return best ? best.allow : true;
}

import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { contrastRatio, readHexTokens } from "./contrast";

const css = readFileSync(path.join(__dirname, "../../app/globals.css"), "utf8");
const light = readHexTokens(css, ".light"); // light scheme block is ":root,\n.light { … }"
const dark = { ...light, ...readHexTokens(css, ".dark") };

/** [text token, background token, minimum ratio] — 4.5 = WCAG AA body text, 3 = large text / UI. */
const PAIRS: [string, string, number][] = [
  ["foreground", "background", 4.5],
  ["foreground", "card", 4.5],
  ["card-foreground", "card", 4.5],
  ["popover-foreground", "popover", 4.5],
  ["muted-foreground", "background", 4.5],
  ["muted-foreground", "card", 4.5],
  ["muted-foreground", "muted", 4.5],
  ["primary-foreground", "primary", 4.5],
  ["secondary-foreground", "secondary", 4.5],
  ["accent-foreground", "accent", 4.5],
  ["success", "success-soft", 4.5],
  ["warning", "warning-soft", 4.5],
  ["info", "info-soft", 4.5],
  ["critical", "critical-soft", 4.5],
  ["destructive", "background", 4.5],
  ["success", "card", 4.5],
  ["ring", "background", 3],
];

describe.each([
  ["light", light],
  ["dark", dark],
])("%s scheme tokens", (_name, tokens) => {
  it.each(PAIRS)("%s on %s meets %s:1", (text, bg, min) => {
    const fg = tokens[text];
    const back = tokens[bg];
    expect(fg, `missing --${text}`).toBeDefined();
    expect(back, `missing --${bg}`).toBeDefined();
    expect(contrastRatio(fg!, back!)).toBeGreaterThanOrEqual(min);
  });
});

describe("brand constants", () => {
  it("green ink is readable as text on white", () => {
    expect(contrastRatio(light["brand-green-ink"]!, "#ffffff")).toBeGreaterThanOrEqual(4.5);
  });
  it("white text on navy is readable", () => {
    expect(contrastRatio("#ffffff", light["brand-navy"]!)).toBeGreaterThanOrEqual(7);
  });
});

describe("contrastRatio", () => {
  it("is 21 for black on white", () => {
    expect(contrastRatio("#000000", "#ffffff")).toBeCloseTo(21, 0);
  });
});

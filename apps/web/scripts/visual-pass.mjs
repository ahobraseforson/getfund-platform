// M0 visual pass of the reference site, using headless Chromium (Playwright).
// Usage: node visual-pass.mjs <outDir>
import { chromium } from "@playwright/test";
import fs from "node:fs/promises";
import path from "node:path";

const out = process.argv[2];
const BASE = "https://getfund.space";
const pages = [
  ["home", "/en/"],
  ["start", "/en/start/"],
  ["first-steps", "/en/start/first-steps/"],
  ["opportunities", "/en/opportunities/"],
  ["grants", "/en/opportunities/grants/"],
  ["detail-yc", "/en/opportunities/y-combinator-9aedf60f/"],
  ["pricing", "/en/pricing/"],
  ["signin", "/en/signin/"],
];
const widths = [
  ["desktop", 1440, 900],
  ["laptop", 1024, 768],
  ["tablet", 768, 1024],
  ["mobile", 390, 844],
];

const report = { capturedAt: new Date().toISOString(), pages: {} };
const browser = await chromium.launch();

async function settle(page) {
  await page.waitForLoadState("networkidle", { timeout: 20000 }).catch(() => {});
  // Scroll through to trigger lazy images and reveal animations, then back to top.
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 600) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 120));
    }
    window.scrollTo(0, 0);
  });
  await page.waitForTimeout(600);
}

for (const [name, url] of pages) {
  report.pages[name] = {};
  for (const [label, w, h] of widths) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    const entry = {};
    try {
      await page.goto(BASE + url, { waitUntil: "domcontentloaded", timeout: 45000 });
      await settle(page);
      await page.screenshot({ path: path.join(out, `${name}-${label}.png`), fullPage: true });
      await page.screenshot({ path: path.join(out, `${name}-${label}-fold.png`) });

      entry.metrics = await page.evaluate(() => {
        const pick = (el) => {
          if (!el) return null;
          const s = getComputedStyle(el);
          const r = el.getBoundingClientRect();
          return {
            tag: el.tagName.toLowerCase(), text: (el.textContent || "").trim().slice(0, 60),
            fontFamily: s.fontFamily, fontSize: s.fontSize, fontWeight: s.fontWeight,
            lineHeight: s.lineHeight, letterSpacing: s.letterSpacing, color: s.color,
            bg: s.backgroundColor, radius: s.borderRadius, padding: s.padding,
            height: Math.round(r.height), width: Math.round(r.width), shadow: s.boxShadow,
            transition: s.transition,
          };
        };
        const header = document.querySelector("header");
        const hs = header ? getComputedStyle(header) : null;
        const primaryCta = [...document.querySelectorAll("a,button")].find((e) =>
          /get matched|start free|find my matches|continue/i.test(e.textContent || ""));
        const main = document.querySelector("main");
        const maxInner = [...document.querySelectorAll("main *")].slice(0, 400)
          .map((e) => e.getBoundingClientRect().width).filter((x) => x < window.innerWidth - 1);
        return {
          docHeight: document.documentElement.scrollHeight,
          theme: document.documentElement.getAttribute("data-theme"),
          header: hs ? { position: hs.position, height: Math.round(header.getBoundingClientRect().height), bg: hs.backgroundColor, backdrop: hs.backdropFilter } : null,
          h1: pick(document.querySelector("h1")),
          h2: pick(document.querySelector("h2")),
          body: pick(document.querySelector("main p")),
          primaryCta: pick(primaryCta),
          input: pick(document.querySelector("main input")),
          mainWidth: main ? Math.round(main.getBoundingClientRect().width) : null,
          widestInner: maxInner.length ? Math.round(Math.max(...maxInner)) : null,
          visibleNavLinks: [...document.querySelectorAll("header a")].filter((a) => a.offsetParent !== null).map((a) => a.textContent.trim()).filter(Boolean),
          menuButton: !!document.querySelector("header button[aria-expanded], header button[aria-controls]"),
          runningAnimations: document.getAnimations().map((a) => a.animationName || a.constructor.name).slice(0, 20),
        };
      });

      // Sticky header check: scroll 800px and see where the header sits.
      entry.headerAfterScroll = await page.evaluate(async () => {
        window.scrollTo(0, 800);
        await new Promise((r) => setTimeout(r, 400));
        const h = document.querySelector("header");
        if (!h) return null;
        const r = h.getBoundingClientRect();
        const s = getComputedStyle(h);
        return { top: Math.round(r.top), visible: r.bottom > 0, bg: s.backgroundColor, shadow: s.boxShadow };
      });
      if (name === "home") await page.screenshot({ path: path.join(out, `${name}-${label}-scrolled.png`) });
      await page.evaluate(() => window.scrollTo(0, 0));

      // Mobile menu.
      if (name === "home" && w < 1024) {
        const btn = page.locator("header button[aria-expanded], header button[aria-controls]").first();
        if (await btn.count()) {
          await btn.click().catch(() => {});
          await page.waitForTimeout(500);
          await page.screenshot({ path: path.join(out, `home-${label}-menu-open.png`) });
          entry.menuOpenLinks = await page.evaluate(() =>
            [...document.querySelectorAll("nav a")].filter((a) => a.offsetParent !== null).map((a) => a.textContent.trim()).filter(Boolean));
        }
      }

      // Hover states (desktop only): primary CTA, first program card link, first plan card.
      if (name === "home" && label === "desktop") {
        entry.hover = [];
        const targets = [
          ["cta", page.getByRole("link", { name: /get matched/i }).first()],
          ["program-card", page.locator("#fund-landing-programs a[href*='/opportunities/']").nth(3)],
          ["perk-tile", page.locator("#fund-landing-perks a[href*='perk=']").first()],
          ["plan-cta", page.getByRole("link", { name: /get autopilot/i }).first()],
          ["faq-item", page.locator("#fund-landing-faq summary, #fund-landing-faq button").first()],
        ];
        for (const [key, loc] of targets) {
          if (!(await loc.count())) { entry.hover.push({ key, found: false }); continue; }
          await loc.scrollIntoViewIfNeeded();
          const style = () => loc.evaluate((el) => {
            const s = getComputedStyle(el);
            return { bg: s.backgroundColor, color: s.color, transform: s.transform, shadow: s.boxShadow, border: s.borderColor, opacity: s.opacity };
          });
          const before = await style();
          await loc.screenshot({ path: path.join(out, `hover-${key}-before.png`) }).catch(() => {});
          await loc.hover();
          await page.waitForTimeout(450);
          const after = await style();
          await loc.screenshot({ path: path.join(out, `hover-${key}-after.png`) }).catch(() => {});
          entry.hover.push({ key, found: true, before, after });
          await page.mouse.move(0, 0);
        }
        // FAQ open behaviour.
        const faq = page.locator("#fund-landing-faq summary, #fund-landing-faq button").first();
        if (await faq.count()) {
          await faq.click().catch(() => {});
          await page.waitForTimeout(400);
          await page.locator("#fund-landing-faq").screenshot({ path: path.join(out, "faq-open.png") }).catch(() => {});
        }
        // Pricing toggle (on /pricing) handled below.
      }

      if (name === "pricing" && label === "desktop") {
        const yearly = page.getByText(/yearly/i).first();
        if (await yearly.count()) {
          await yearly.click().catch(() => {});
          await page.waitForTimeout(500);
          await page.screenshot({ path: path.join(out, "pricing-desktop-yearly-fold.png") });
          entry.yearlyPrices = await page.evaluate(() => (document.body.innerText.match(/\$\s?\d+[^\n]{0,20}/g) || []).slice(0, 10));
        }
      }

      if (name === "home" && label === "desktop") {
        // Reduced-motion and dark-mode variants of the fold.
        await page.emulateMedia({ colorScheme: "dark" });
        await page.reload({ waitUntil: "domcontentloaded" });
        await settle(page);
        await page.screenshot({ path: path.join(out, "home-desktop-dark-fold.png") });
        entry.darkTheme = await page.evaluate(() => ({
          theme: document.documentElement.getAttribute("data-theme"),
          bodyBg: getComputedStyle(document.body).backgroundColor,
        }));
      }
    } catch (err) {
      entry.error = String(err).slice(0, 300);
    }
    report.pages[name][label] = entry;
    await ctx.close();
    console.log("done", name, label, entry.error ? "ERROR " + entry.error : "");
  }
}

await browser.close();
await fs.writeFile(path.join(out, "report.json"), JSON.stringify(report, null, 2));
console.log("report written");

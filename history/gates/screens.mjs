// Gate (browser): the screenshots the pull request shows, and reflow. Serves the checkout, opens the
// default case on its decision (?step=4) and saves history/screens/<width>-<theme>.png at 1920 × 1080,
// 1280 × 720 and 375 × 812, light and dark (deviceScaleFactor 1). Then, at 320 px wide in both themes,
// every step of the default case must reflow: no sideways page scrolling and no element wider than the
// window. A planted control (a 400 px block) must be caught first. Prints SCREENS OK.
import path from "node:path";
import { mkdir } from "node:fs/promises";
import { fileURLToPath, pathToFileURL } from "node:url";
const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const { launchBrowser, serveStatic } = await import(pathToFileURL(path.join(APP, "tests/lib/harness.mjs")).href);
const OUT = path.join(APP, "history", "screens");
await mkdir(OUT, { recursive: true });
const server = await serveStatic(APP, 8000 + Math.floor(Math.random() * 900));
const browser = await launchBrowser();
const fail = [];
const SIZES = [[1920, 1080], [1280, 720], [375, 812]];

async function page(width, height, theme) {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, colorScheme: theme });
  await ctx.addInitScript((t) => { try { localStorage.setItem("vc-theme", t); } catch { /* blocked */ } }, theme);
  return { ctx, p: await ctx.newPage() };
}
const wide = (p) => p.evaluate(() => {
  const out = [];
  if (document.documentElement.scrollWidth > innerWidth + 1) out.push(`the page scrolls sideways (${document.documentElement.scrollWidth} px)`);
  for (const el of document.querySelectorAll("body *")) {
    if (el.closest("dialog:not([open]), [hidden], .vc-table-wrap, .vc-visually-hidden")) continue;
    const r = el.getBoundingClientRect();
    if (r.width > 0 && r.right > innerWidth + 1 && getComputedStyle(el).position !== "fixed") { out.push(`${el.tagName.toLowerCase()}${el.id ? `#${el.id}` : ""}.${[...el.classList].slice(0, 2).join(".")} ends at ${Math.round(r.right)} px`); if (out.length > 4) break; }
  }
  return out;
});

for (const theme of ["light", "dark"]) {
  for (const [w, h] of SIZES) {
    const { ctx, p } = await page(w, h, theme);
    await p.goto(`${server.base}?case=early-pay&step=4&guide=0`);
    await p.waitForSelector("#btn-decide", { timeout: 20000 });
    await p.waitForTimeout(400);
    await p.screenshot({ path: path.join(OUT, `${w}-${theme}.png`), fullPage: w < 1000 });
    await ctx.close();
  }
  // Reflow at 320 px: the control first, then every step.
  const { ctx, p } = await page(320, 640, theme);
  await p.goto(`${server.base}?case=early-pay&guide=0`);
  await p.waitForSelector('html[data-boot="ready"]', { timeout: 20000 });
  await p.evaluate(() => { const d = document.createElement("div"); d.id = "planted"; d.style.width = "400px"; d.style.height = "4px"; document.getElementById("main").append(d); });
  if (!(await wide(p)).length) fail.push(`${theme}: the reflow check missed a planted 400 px block`);
  await p.evaluate(() => document.getElementById("planted").remove());
  for (const n of [0, 1, 2, 3, 4, 5]) {
    if (n > 0) { await p.goto(`${server.base}?case=early-pay&step=${n}&guide=0`); await p.waitForSelector('html[data-boot="ready"]', { timeout: 20000 }); await p.waitForTimeout(300); }
    const w = await wide(p);
    if (w.length) fail.push(`${theme} 320 px step ${n}: ${w.join("; ")}`);
  }
  await ctx.close();
}
await browser.close();
await server.close();
if (fail.length) { console.log(fail.join("\n")); process.exit(1); }
console.log(`6 screenshots in history/screens; every step reflows at 320 px in both themes\nSCREENS OK`);

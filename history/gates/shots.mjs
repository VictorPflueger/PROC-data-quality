// Gate: screenshots of every step of the default case at 1920 × 1080, 1280 × 720 and 375 px wide, in light and dark,
// taken from this checkout into history/screens/, each a PNG of the right width, and the page does not scroll
// sideways at 375 px. Prints SHOTS OK.
import { mkdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const { launchBrowser, serveStatic } = await import(pathToFileURL(path.join(APP, "tests/lib/harness.mjs")).href);
const OUT = path.join(APP, "history/screens");
mkdirSync(OUT, { recursive: true });
const SIZES = [[1920, 1080], [1280, 720], [375, 812]];
const STEPS = (process.env.SHOT_STEPS || "0,1,2,3,4,5").split(",").map(Number);
const server = await serveStatic(APP, 8100 + Math.floor(Math.random() * 800));
const browser = await launchBrowser();
const fail = [];
let n = 0;
for (const theme of ["light", "dark"]) for (const [w, h] of SIZES) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, colorScheme: theme, deviceScaleFactor: 1 });
  await ctx.addInitScript((t) => { try { localStorage.setItem("vc-theme", t); } catch {} }, theme);
  for (const s of STEPS) {
    const page = await ctx.newPage();
    await page.goto(`${server.base}?case=early-pay&step=${s}&guide=0`, { waitUntil: "load" });
    await page.waitForSelector(".vc-claim", { timeout: 15000 }).catch(() => fail.push(`${theme} ${w} step ${s}: no claim`));
    await page.waitForTimeout(500);
    const dark = await page.evaluate(() => document.documentElement.dataset.theme || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"));
    if (dark !== theme) fail.push(`${theme} ${w} step ${s}: theme is ${dark}`);
    const sx = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    if (sx > 1) fail.push(`${theme} ${w} step ${s}: scrolls sideways by ${sx} px`);
    const file = path.join(OUT, `step${s}-${w}-${theme}.png`);
    await page.screenshot({ path: file, fullPage: w === 375 });
    const png = readFileSync(file);
    if (png.readUInt32BE(16) !== w) fail.push(`${file}: width ${png.readUInt32BE(16)}`);
    n++;
    await page.close();
  }
  await ctx.close();
}
await browser.close();
await server.close();
if (fail.length) { console.log(fail.join("\n")); process.exit(1); }
console.log(`${n} screenshots in history/screens\nSHOTS OK`);

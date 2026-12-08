// Gate oracle (G5): nothing moves on by itself. Each state the presenter can leave the default case in is
// opened in its own page and left alone for IDLE_MS (default 30 s): the guide open on start; steps 1 to 3
// by link; step 4 before the decision; step 4 just decided; step 5 with the drafts waiting; the end with the
// report. Before and after, it reads the current step (aria-current="step"), the claim, the open dialogs,
// the decision bar's words and the key figures; any change fails the gate, and so does a Play control or a
// countdown. The states wait side by side. Control: a page whose script presses the bar's Next after 3 s
// must be caught first. Prints IDLE GATE OK.
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const { launchBrowser, serveStatic } = await import(pathToFileURL(path.join(APP, "tests/lib/harness.mjs")).href);
const IDLE_MS = Number(process.env.IDLE_MS || 30000);
const server = await serveStatic(APP, 8000 + Math.floor(Math.random() * 900));
const browser = await launchBrowser();

const read = (p) => p.evaluate(() => ({
  step: document.querySelector('#steps .vc-step__button[aria-current="step"]')?.dataset.step,
  claim: document.querySelector("#claim")?.innerText.trim(),
  dialogs: [...document.querySelectorAll("dialog[open]")].map((d) => d.id).join(","),
  bar: document.querySelector("#turn")?.innerText.replace(/\s+/g, " ").trim(),
  figures: [...document.querySelectorAll("[data-vc-kpi] .vc-stat__value")].map((e) => e.textContent.trim()).join(" | "),
  play: !!document.querySelector("#play, [data-play]") || [...document.querySelectorAll("button")].some((b) => /^(play|pause|resume|replay)$/i.test(b.innerText.trim())),
  countdown: /\bnext in\b|\bin \d+\s?s\b|\bplaying\b/i.test(document.body.innerText)
}));
async function open(query, prep, plant = false) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  await ctx.route(/^https?:\/\/(?!127\.0\.0\.1)/, (r) => r.abort());
  if (plant) await ctx.addInitScript(() => setTimeout(() => document.querySelector("#btn-cta, #btn-start")?.click(), 3000));
  const page = await ctx.newPage();
  await page.goto(`${server.base}${query}`);
  await page.waitForSelector('html[data-boot="ready"]', { timeout: 20000 });
  await page.waitForTimeout(600);
  if (prep) await prep(page);
  await page.waitForTimeout(400);
  return { ctx, page };
}
const decide = async (p) => { await p.waitForSelector("#btn-decide", { timeout: 15000 }); await p.click("#btn-decide"); await p.waitForSelector("#btn-cta", { timeout: 5000 }); };
const toDrafts = async (p) => { await decide(p); await p.click("#btn-cta"); await p.waitForSelector("#btn-approve-draft", { timeout: 10000 }); };
const toEnd = async (p) => { await toDrafts(p); for (let i = 0; i < 10 && await p.locator("#btn-approve-draft").count(); i += 1) { await p.click("#btn-approve-draft"); await p.waitForTimeout(200); } await p.waitForSelector("#dq-report", { timeout: 15000 }); };
const STATES = [
  ["the guide open on start", "", async (p) => p.waitForSelector("dialog#guide[open]", { timeout: 5000 })],
  ["step 1 by link", "?step=1&guide=0", null],
  ["step 2 by link", "?step=2&guide=0", null],
  ["step 3 by link", "?step=3&guide=0", null],
  ["step 4 before the decision", "?step=4&guide=0", async (p) => p.waitForSelector("#btn-decide", { timeout: 15000 })],
  ["step 4 just decided", "?step=4&guide=0", decide],
  ["step 5, the drafts waiting", "?step=4&guide=0", toDrafts],
  ["the end, the report", "?step=4&guide=0", toEnd]
];
const fail = [];
// Control first: a planted auto-press must change what the page shows.
{
  const { ctx, page } = await open("?step=4&guide=0", decide, true);
  const before = await read(page);
  await page.waitForTimeout(Math.min(IDLE_MS, 6000));
  const after = await read(page);
  if (JSON.stringify(before) === JSON.stringify(after)) fail.push("control: a planted auto-press was not caught");
  await ctx.close();
}
const open_ = await Promise.all(STATES.map(async ([name, q, prep]) => ({ name, ...(await open(q, prep)) })));
const before = await Promise.all(open_.map((s) => read(s.page)));
await new Promise((r) => setTimeout(r, IDLE_MS));
const after = await Promise.all(open_.map((s) => read(s.page)));
open_.forEach((s, i) => {
  const a = before[i], b = after[i];
  const changed = Object.keys(a).filter((k) => k !== "play" && k !== "countdown" && a[k] !== b[k]);
  if (changed.length) fail.push(`${s.name}: ${changed.map((k) => `${k} "${a[k]}" became "${b[k]}"`).join("; ")}`);
  if (a.play || b.play) fail.push(`${s.name}: a Play control`);
  if (a.countdown || b.countdown) fail.push(`${s.name}: a countdown`);
  console.log(`${changed.length || a.play || a.countdown ? "FAIL" : "ok  "}  ${s.name}: held ${IDLE_MS / 1000} s on step ${a.step}`);
});
await Promise.all(open_.map((s) => s.ctx.close()));
await browser.close(); await server.close();
if (fail.length) { for (const f of fail) console.log(`FAIL  ${f}`); process.exit(1); }
console.log("IDLE GATE OK");

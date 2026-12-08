// Gate (browser): every step of every case is laid out as a Vici 2.0 exhibit, nothing moves on by itself,
// no record id shows, and a full run leaves only the storage keys Vici allows.
// Serves the checkout on 127.0.0.1, opens ?case=<id>&step=<n>&guide=0 for each case and step and checks:
//   lang en-GB; the band (vc-header) with a SIMULATION vc-tag and a vc-stepper whose current step is aria-current="step";
//   one h1.vc-claim with a <mark>; 2 to 4 [data-vc-kpi] vc-stat figures inside one .vc-figures; every
//   figure.vc-exhibit with a vc-exhibit__no number, a vc-exhibit__source line and at most one .is-point;
//   on the decision step a vc-turn region labelled "Your turn"; the byline (.vc-byline) after the main content;
//   recordIdProblems(document.body.innerText, ids of data/world.js) empty; shortFormProblems of the step (band,
//   screen and foot) empty, so every short form is written out where the step first shows it.
// Idle: for each step of the default case, waits IDLE_MS (default 30000) with no input and checks the same step is
//   current, the same claim shows and no countdown or "playing" words appear.
// Storage: a fresh context walks every step of the default case and decides along the recommended path, then
//   storedKeyProblems(keys, { prefix: "dq" }) must be empty.
// Prints EXHIBIT OK.
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const VICI = process.env.VICI_DIR || path.resolve(APP, "..", "ViciDesign");
const { launchBrowser, serveStatic } = await import(pathToFileURL(path.join(APP, "tests/lib/harness.mjs")).href);
const { recordIdProblems } = await import(pathToFileURL(path.join(VICI, "scripts/lib/ids.mjs")).href);
const { storedKeyProblems } = await import(pathToFileURL(path.join(VICI, "scripts/lib/storage.mjs")).href);
const { shortFormProblems } = await import(pathToFileURL(path.join(VICI, "scripts/lib/shortforms.mjs")).href);
const CASES = (process.env.DQ_CASES || "early-pay,punchout,unclassified,requester,onboarding,duplicate").split(",");
const STEPS = [0, 1, 2, 3, 4, 5];
const DECISION_STEP = 4;
const IDLE_MS = Number(process.env.IDLE_MS || 30000);
const server = await serveStatic(APP, 8000 + Math.floor(Math.random() * 900));
const base = server.base;
const browser = await launchBrowser();
const fail = [];
const note = (where, what) => fail.push(`${where}: ${what}`);

async function open(ctx, q) {
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(`${base}?${q}&guide=0`, { waitUntil: "load" });
  await page.waitForSelector('html[data-boot="ready"]', { timeout: 20000 }).catch(() => {});
  await page.waitForTimeout(400);
  return { page, errors };
}

async function layout(page) {
  return page.evaluate(() => {
    const q = (s) => document.querySelector(s);
    const qa = (s) => [...document.querySelectorAll(s)];
    const header = q(".vc-header");
    const visible = (el) => !!el && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== "hidden";
    const figs = qa(".vc-figures [data-vc-kpi]").filter(visible);
    const exhibits = qa("figure.vc-exhibit").filter(visible).map((f) => ({
      no: !!f.querySelector(".vc-exhibit__no") && /^(Exhibit|Abbildung)\s+\d/.test(f.querySelector(".vc-exhibit__no").textContent.trim()),
      source: !!f.querySelector(".vc-exhibit__source"), points: f.querySelectorAll(".is-point").length,
    }));
    const turn = qa(".vc-turn").filter(visible);
    const byline = q(".vc-byline");
    const main = q("main") || q(".vc-claim");
    const WORLD = window.WORLD;
    const ids = new Set();
    const walk = (o) => { if (Array.isArray(o)) o.forEach(walk); else if (o && typeof o === "object") for (const [k, v] of Object.entries(o)) { if (/(^|_)(id|code)$/.test(k) && (typeof v === "string" || typeof v === "number")) ids.add(String(v)); else walk(v); } };
    walk(WORLD);
    return {
      lang: document.documentElement.lang,
      sim: !!header && [...header.querySelectorAll(".vc-tag")].some((t) => /^(SIMULATION|LIVE)$/.test(t.textContent.trim())),
      stepper: !!header?.querySelector(".vc-stepper [aria-current='step']"),
      current: header?.querySelector(".vc-stepper [aria-current='step']")?.textContent.trim() || "",
      claims: qa("h1.vc-claim").filter(visible).length, claimMark: !!q("h1.vc-claim mark"),
      claim: q("h1.vc-claim")?.textContent.trim() || "",
      figs: figs.length, figsOneRow: qa(".vc-figures").filter(visible).length === 1,
      exhibits, turns: turn.map((t) => ({ region: t.getAttribute("role") === "region", label: t.getAttribute("aria-label") })),
      byline: !!byline && (!main || !!(main.compareDocumentPosition(byline) & Node.DOCUMENT_POSITION_FOLLOWING) || !!byline.closest(".vc-screen__foot")),
      text: document.body.innerText, ids: [...ids],
      // The step as a visitor reads it, for the short forms: the band, the screen and its foot (closed dialogs left out).
      html: [q(".vc-header"), q("main"), q(".vc-screen__foot")].filter(Boolean).map((e) => e.outerHTML).join(" ").replace(/<!--[\s\S]*?-->/g, ""),
    };
  });
}

const CLOCKISH = /\b(next in|in \d+\s*s\b|playing|plays by itself|weiter in)\b/i;
for (const c of CASES) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  for (const s of STEPS) {
    const where = `${c} step ${s}`;
    const { page, errors } = await open(ctx, `case=${c}&step=${s}`);
    const L = await layout(page);
    if (L.lang !== "en-GB") note(where, `lang is "${L.lang}"`);
    if (!L.sim) note(where, "no SIMULATION or LIVE vc-tag in the band");
    if (!L.stepper) note(where, "no vc-stepper with aria-current=step in the band");
    if (L.claims !== 1 || !L.claimMark) note(where, `claims ${L.claims}, mark ${L.claimMark}`);
    if (L.figs < 2 || L.figs > 4 || !L.figsOneRow) note(where, `${L.figs} key figures, one row ${L.figsOneRow}`);
    if (s > 0 && !L.exhibits.length) note(where, "no exhibit");
    L.exhibits.forEach((e, i) => { if (!e.no || !e.source || e.points > 1) note(where, `exhibit ${i + 1}: number ${e.no}, source ${e.source}, points ${e.points}`); });
    if (s === DECISION_STEP && !L.turns.length) note(where, "no decision bar (vc-turn)");
    L.turns.forEach((t) => { if (!t.region || t.label !== "Your turn") note(where, `vc-turn role region ${t.region}, label ${t.label}`); });
    if (!L.byline) note(where, "byline missing or not after the content");
    const ids = recordIdProblems(L.text, L.ids);
    if (ids.length) note(where, ids.slice(0, 3).join("; "));
    const sf = shortFormProblems(L.html);
    if (sf.length) note(where, sf.slice(0, 3).join("; "));
    if (CLOCKISH.test(L.text)) note(where, `words of a walk: ${L.text.match(CLOCKISH)[0]}`);
    if (c === CASES[0]) {
      await page.waitForTimeout(IDLE_MS);
      const after = await layout(page);
      if (after.current !== L.current || after.claim !== L.claim) note(where, `moved on by itself after ${IDLE_MS / 1000} s: "${L.current}" → "${after.current}"`);
      if (CLOCKISH.test(after.text)) note(where, "a countdown or playing words after idling");
    }
    if (errors.length) note(where, `page error: ${errors[0]}`);
    await page.close();
    console.log(`checked ${where}`);
  }
  await ctx.close();
}

// Storage after a full run in a fresh browser: every step by the band's Next, deciding with each Your turn's primary action.
{
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const page = await ctx.newPage();
  await page.goto(`${base}?guide=0`, { waitUntil: "load" });
  await page.waitForSelector('html[data-boot="ready"]', { timeout: 20000 });
  for (let i = 0; i < 40; i++) {
    const done = await page.evaluate(() => /Nothing was sent/i.test(document.body.innerText));
    if (done) break;
    const btn = page.locator(".vc-turn .vc-button--primary:visible, [data-dq-next]:visible").first();
    if (!(await btn.count())) break;
    await btn.click();
    await page.waitForTimeout(500);
  }
  const reached = await page.evaluate(() => /Nothing was sent/i.test(document.body.innerText));
  if (!reached) note("full run", "did not reach \"Nothing was sent\"");
  const keys = await page.evaluate(async () => ({ local: Object.keys(localStorage), session: Object.keys(sessionStorage),
    databases: (await indexedDB.databases()).map((d) => d.name), caches: await caches.keys(), cookie: document.cookie }));
  const sp = storedKeyProblems(keys, { prefix: "dq" });
  const planted = storedKeyProblems({ ...keys, local: [...keys.local, "dq.planted"] }, { prefix: "dq" });
  if (!planted.length) note("storage", "a planted key was not caught");
  if (sp.length) note("storage", sp.join("; "));
  await ctx.close();
}

await browser.close();
await server.close();
if (fail.length) { console.log(fail.join("\n")); console.log(`${fail.length} problem(s)`); process.exit(1); }
console.log(`${CASES.length} cases × ${STEPS.length} steps, idle ${IDLE_MS / 1000} s on each step of ${CASES[0]}\nEXHIBIT OK`);

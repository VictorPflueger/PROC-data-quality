// Gate oracle (G6): the first view at 1280 × 720, as a visitor sees it after closing the guide (?guide=0),
// in both themes. Requires, in view without scrolling:
//   the band (header.vc-header): the name with its icon, a SIMULATION or LIVE vc-tag, the vc-stepper with one
//   aria-current="step", "How it works" and the theme toggle, all on one row;
//   one h1.vc-claim with one <mark>;
//   2 to 4 [data-vc-kpi] figures in one .vc-figures row, top right: on one row, right of the claim's start and
//   level with the claim;
//   a numbered figure.vc-exhibit ("Exhibit n.m") with a .vc-exhibit__source line and at most one .is-point
//   (Vici's rule); the tip's catalogue of rules has no point yet, since the agent has not run, so the
//   point is required on the first case screen after Start (Spot), with nothing else moved;
//   the vc-turn decision bar (role region, "Your turn") in view;
//   the byline (.vc-byline) in the foot, after the main content.
// Control: the same checks on a page whose figures are moved under the claim must fail first.
// Prints EXHIBIT LAYOUT OK.
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const { launchBrowser, serveStatic } = await import(pathToFileURL(path.join(APP, "tests/lib/harness.mjs")).href);
const server = await serveStatic(APP, 8000 + Math.floor(Math.random() * 900));
const browser = await launchBrowser();

async function look(theme, sabotage = false, start = false) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  await ctx.route(/^https?:\/\/(?!127\.0\.0\.1)/, (r) => r.abort());
  await ctx.addInitScript((t) => { try { localStorage.setItem("vc-theme", t); } catch { /* blocked */ } }, theme);
  const page = await ctx.newPage();
  await page.goto(`${server.base}?guide=0`);
  await page.waitForSelector('html[data-boot="ready"]', { timeout: 20000 });
  await page.waitForFunction(() => !document.getElementById("boot"), null, { timeout: 5000 });
  await page.waitForTimeout(500);
  if (start) { await page.click("#btn-start"); await page.waitForSelector("figure.vc-exhibit .is-point", { timeout: 15000 }).catch(() => {}); await page.waitForTimeout(400); }
  if (sabotage) await page.evaluate(() => { const f = document.querySelector(".vc-figures"); document.querySelector("#claim").after(f); f.style.display = "block"; });
  const r = await page.evaluate((needPoint) => {
    const p = [];
    const q = (s) => document.querySelector(s), qa = (s) => [...document.querySelectorAll(s)];
    const box = (e) => e.getBoundingClientRect();
    const inView = (e) => { const b = box(e); return b.width > 0 && b.height > 0 && b.top >= 0 && b.bottom <= innerHeight + 1 && b.left >= 0 && b.right <= innerWidth + 1; };
    const band = q("header.vc-header");
    if (!band || !inView(band)) p.push("no band in view");
    else {
      const brand = band.querySelector(".vc-header__brand");
      if (!brand || !/Data Quality Agent/.test(brand.textContent) || !brand.querySelector(".vc-icon--check")) p.push("band: name with its check icon");
      if (![...band.querySelectorAll(".vc-tag")].some((t) => /^(SIMULATION|LIVE)$/.test(t.textContent.trim()))) p.push("band: SIMULATION or LIVE tag");
      if (band.querySelectorAll('.vc-stepper [aria-current="step"]').length !== 1) p.push("band: one current step in the stepper");
      const guide = band.querySelector("#btn-guide"), theme = band.querySelector("[data-vc-theme-toggle]");
      if (!guide || !/How it works/.test(guide.textContent) || !inView(guide)) p.push("band: How it works");
      if (!theme || !inView(theme)) p.push("band: theme toggle");
      const tops = [brand, band.querySelector(".vc-stepper"), guide, theme].filter(Boolean).map((e) => box(e).top + box(e).height / 2);
      if (Math.max(...tops) - Math.min(...tops) > 12) p.push("band: not on one row");
    }
    const claims = qa("h1.vc-claim");
    if (claims.length !== 1 || claims[0].querySelectorAll("mark").length !== 1 || !inView(claims[0])) p.push("one h1.vc-claim with one mark, in view");
    const rows = qa(".vc-figures"), figs = qa(".vc-figures [data-vc-kpi]");
    if (rows.length !== 1 || figs.length < 2 || figs.length > 4) p.push(`2 to 4 key figures in one row (${figs.length})`);
    else {
      const t = figs.map((f) => Math.round(box(f).top));
      if (new Set(t).size !== 1) p.push("key figures not on one row");
      const c = box(claims[0]), fr = box(rows[0]);
      if (fr.left <= c.left + c.width / 2 || fr.top > c.bottom || !figs.every(inView)) p.push("key figures not top right, beside the claim");
    }
    const ex = qa("figure.vc-exhibit").filter((f) => box(f).height > 0);
    const good = ex.filter((f) => /^Exhibit \d+\.\d+$/.test(f.querySelector(".vc-exhibit__no")?.textContent.trim() || "") && f.querySelector(".vc-exhibit__source") && (!needPoint || f.querySelectorAll(".is-point").length === 1));
    if (!good.length) p.push(needPoint ? "no numbered exhibit with one point and a source line" : "no numbered exhibit with a source line");
    if (ex.some((f) => f.querySelectorAll(".is-point").length > 1)) p.push("an exhibit with more than one point");
    const turn = q(".vc-turn");
    if (!turn || turn.getAttribute("role") !== "region" || turn.getAttribute("aria-label") !== "Your turn" || !inView(turn)) p.push("the decision bar in view");
    const by = q(".vc-byline");
    if (!by || !by.closest(".vc-screen__foot") || !(q("main").compareDocumentPosition(by) & Node.DOCUMENT_POSITION_FOLLOWING)) p.push("byline in the foot after the main content");
    return p;
  }, start);
  await ctx.close();
  return r;
}
const fail = [];
const control = await look("light", true);
if (!control.some((p) => /top right/.test(p) || /one row/.test(p))) fail.push(`control: figures moved under the claim not caught (${control.join("; ")})`);
for (const theme of ["light", "dark"]) for (const start of [false, true]) {
  const p = await look(theme, false, start);
  const where = `1280 × 720, ${theme}, ${start ? "Spot after Start" : "first view"}`;
  console.log(`${p.length ? "FAIL" : "ok  "}  ${where}${p.length ? `: ${p.join("; ")}` : ""}`);
  fail.push(...p.map((x) => `${where}: ${x}`));
}
await browser.close(); await server.close();
if (fail.length) { for (const f of fail) console.log(`FAIL  ${f}`); process.exit(1); }
console.log("EXHIBIT LAYOUT OK");

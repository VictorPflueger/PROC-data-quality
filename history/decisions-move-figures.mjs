// Gate oracle (G8): every decision moves the key figures it changes, through Vici.figure. Wraps
// window.Vici.figure after boot to log each call (the [data-vc-kpi] tile, the value shown before, the new
// value), then takes each decision a person can take:
//   approve each fix path of the default case, and reject a draft: at least one key figure's value moves;
//   accept the risk: nothing is fixed, so every value stays and the tiles' notes say "risk accepted";
//   the review of AI suggestions (unclassified case): it decides what the paths can fix, so the same path
//   approved after "approve all" and after "reject all" moves Records fixed to two different values.
// Control: rejecting a path is not a decision that changes a figure; the log must show no moved figure
// there, so a logger that counts every call as a move is caught. Prints DECISIONS MOVE FIGURES OK.
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const { launchBrowser, serveStatic } = await import(pathToFileURL(path.join(APP, "tests/lib/harness.mjs")).href);
const server = await serveStatic(APP, 8000 + Math.floor(Math.random() * 900));
const browser = await launchBrowser();

async function open(q) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  await ctx.route(/^https?:\/\/(?!127\.0\.0\.1)/, (r) => r.abort());
  const page = await ctx.newPage();
  await page.goto(`${server.base}${q}&guide=0`);
  await page.waitForSelector('html[data-boot="ready"]', { timeout: 20000 });
  await page.evaluate(() => {
    window.__figs = [];
    const orig = window.Vici.figure.bind(window.Vici);
    window.Vici.figure = (el, value, opts) => {
      const kpi = el.closest("[data-vc-kpi]");
      const before = kpi?.querySelector(".vc-stat__value")?.cloneNode(true);
      before?.querySelectorAll(".vc-stat__was, .vc-stat__unit, .vc-visually-hidden").forEach((x) => x.remove());
      window.__figs.push({ kpi: kpi?.dataset.vcKpi || null, from: before?.textContent.trim() ?? null, to: String(value), mark: !!opts?.mark });
      return orig(el, value, opts);
    };
  });
  return { ctx, page };
}
const moved = async (page, act) => {
  await page.evaluate(() => { window.__figs = []; });
  await act();
  await page.waitForTimeout(600);
  return (await page.evaluate(() => window.__figs)).filter((f) => f.kpi && f.from !== f.to);
};
const fail = [];
const report = (name, m) => { console.log(`${m.length ? "ok  " : "FAIL"}  ${name}: ${m.map((f) => `${f.kpi} ${f.from} to ${f.to}`).join("; ") || "no key figure moved"}`); if (!m.length) fail.push(name); };
const REC = (p) => `th[data-path="${p}"] [data-action="approve"]`;
const waitOpts = (page) => page.waitForSelector('th[data-recommended="true"] [data-action="approve"]:not([disabled])', { timeout: 15000 });

// Control: rejecting one path moves no figure.
{
  const { ctx, page } = await open("?case=early-pay&step=4");
  await waitOpts(page);
  const m = await moved(page, () => page.click('th[data-path="A"] [data-action="reject"]'));
  if (m.length) fail.push(`control: rejecting path A counted as a move (${m.map((f) => f.kpi).join(", ")})`);
  await ctx.close();
}
for (const p of ["A", "B", "C"]) {
  const { ctx, page } = await open("?case=early-pay&step=4");
  await waitOpts(page);
  report(`approve path ${p}`, await moved(page, () => page.click(REC(p))));
  if (p === "C") {
    await page.click("#btn-cta");
    await page.waitForSelector('.draft[data-status="pending"]', { timeout: 10000 });
    report("reject a draft of path C", await moved(page, () => page.click('.draft[data-status="pending"] [data-action="reject"] >> nth=0')));
  }
  await ctx.close();
}
{
  const { ctx, page } = await open("?case=early-pay&step=4");
  await page.waitForSelector("#nothing-reason:not([disabled])", { timeout: 15000 });
  await page.fill("#nothing-reason", "Lower priority this quarter.");
  const m = await moved(page, () => page.click('th[data-path="nothing"] [data-action="accept"]'));
  const notes = await page.$$eval("[data-vc-kpi] .vc-stat__note", (e) => e.map((x) => x.textContent.trim()));
  const valuesKept = m.every((f) => f.kpi === "Detection to decision");
  const ok = valuesKept && notes.filter((n) => /risk accepted/.test(n)).length >= 2;
  console.log(`${ok ? "ok  " : "FAIL"}  accept the risk: values kept, notes ${notes.join(" | ")}`);
  if (!ok) fail.push("accept the risk: a value moved or the notes do not say risk accepted");
  await ctx.close();
}
{
  const fixed = {};
  for (const how of ["approved", "rejected"]) {
    const { ctx, page } = await open("?case=unclassified&step=2");
    await page.waitForSelector(".review-table", { timeout: 15000 });
    if (how === "approved") await page.click("#btn-review-all");
    else for (const b of await page.locator('.review-table [data-action="reject"], .review-table button:has-text("Reject")').all()) await b.click();
    await page.click("#btn-review-confirm");
    await page.click('#steps .vc-step__button[data-step="4"]').catch(() => {});
    await waitOpts(page);
    const m = await moved(page, () => page.click('th[data-path="C"] [data-action="approve"]'));
    fixed[how] = m.find((f) => f.kpi === "Records fixed")?.to ?? null;
    await ctx.close();
  }
  const ok = fixed.approved && fixed.rejected && fixed.approved !== fixed.rejected;
  console.log(`${ok ? "ok  " : "FAIL"}  the review carries into the figures: path C fixes ${fixed.approved} after approve all, ${fixed.rejected} after reject all`);
  if (!ok) fail.push("the review does not move Records fixed");
}
await browser.close(); await server.close();
if (fail.length) { for (const f of fail) console.log(`FAIL  ${f}`); process.exit(1); }
console.log("DECISIONS MOVE FIGURES OK");

// Gate oracle (G10): over a full simulated run in a fresh browser, Vici's storedKeyProblems (what the
// browser keeps) and recordIdProblems (record ids on screen) report nothing. The run: open the default case
// in a new context, type a test key into the live dialog and close it (the key must not be kept), Start,
// read every step's screen text, approve the recommended path, approve every draft, read the report. Every
// id and code in data/world.js counts as a record id. Controls first: a planted storage key and a planted
// record id in the screen text must each be caught, or the oracle fails. Prints RUN CHECKS OK.
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const VICI = process.env.VICI_DIR || path.resolve(APP, "..", "ViciDesign");
const { launchBrowser, serveStatic, MOCK_KEY } = await import(pathToFileURL(path.join(APP, "tests/lib/harness.mjs")).href);
const { recordIdProblems } = await import(pathToFileURL(path.join(VICI, "scripts/lib/ids.mjs")).href);
const { storedKeyProblems } = await import(pathToFileURL(path.join(VICI, "scripts/lib/storage.mjs")).href);
const server = await serveStatic(APP, 8000 + Math.floor(Math.random() * 900));
const browser = await launchBrowser();
const fail = [];
const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
await ctx.route(/^https?:\/\/(?!127\.0\.0\.1)/, (r) => r.abort());
const page = await ctx.newPage();
await page.goto(`${server.base}?guide=0`);
await page.waitForSelector('html[data-boot="ready"]', { timeout: 20000 });
const ids = await page.evaluate(() => {
  const out = new Set();
  const walk = (o) => { if (Array.isArray(o)) o.forEach(walk); else if (o && typeof o === "object") for (const [k, v] of Object.entries(o)) { if (/(^|_)(id|code)$/.test(k) && (typeof v === "string" || typeof v === "number")) out.add(String(v)); else walk(v); } };
  walk(window.WORLD);
  return [...out];
});
const screens = [];
const grab = async (name) => screens.push([name, await page.evaluate(() => document.body.innerText)]);
// The key typed into the live dialog, then the dialog closed.
await page.click("#btn-live");
await page.fill("#api-key-input", MOCK_KEY);
await page.keyboard.press("Escape");
await page.waitForTimeout(300);
await grab("the tip");
await page.click("#btn-start");
for (const n of [1, 2, 3, 4]) {
  await page.click(`#steps .vc-step__button[data-step="${n}"]`);
  if (n === 4) await page.waitForSelector("#btn-decide", { timeout: 15000 });
  await page.waitForTimeout(400);
  await grab(`step ${n}`);
}
await page.click("#btn-decide");
await page.waitForSelector("#btn-cta", { timeout: 5000 });
await grab("step 4 decided");
await page.click("#btn-cta");
await page.waitForSelector("#btn-approve-draft", { timeout: 10000 });
await grab("step 5 drafts");
for (let i = 0; i < 10 && await page.locator("#btn-approve-draft").count(); i += 1) { await page.click("#btn-approve-draft"); await page.waitForTimeout(200); }
await page.waitForSelector("#dq-report", { timeout: 15000 });
await grab("the report");
const keys = await page.evaluate(async () => ({ local: Object.keys(localStorage), session: Object.keys(sessionStorage),
  databases: (await indexedDB.databases()).map((d) => d.name), caches: await caches.keys(), cookie: document.cookie }));
const values = await page.evaluate(() => [...Object.values(localStorage), ...Object.values(sessionStorage)].join("\n"));
await ctx.close(); await browser.close(); await server.close();

// Controls.
if (!storedKeyProblems({ ...keys, local: [...keys.local, "dq.anthropic.key"] }, { prefix: "dq" }).length) fail.push("control: a planted storage key was not caught");
const someId = ids.find((x) => x.length >= 5) || ids[0];
if (!recordIdProblems(`Order ${someId} is late`, ids).length) fail.push(`control: a planted record id (${someId}) was not caught`);
// The run.
const sp = storedKeyProblems(keys, { prefix: "dq" });
if (sp.length) fail.push(`storage: ${sp.join("; ")}`);
if (values.includes(MOCK_KEY)) fail.push("storage: the typed key is kept");
console.log(`kept after the run: local ${JSON.stringify(keys.local)}, session ${JSON.stringify(keys.session)}`);
for (const [name, text] of screens) {
  const p = recordIdProblems(text, ids);
  console.log(`${p.length ? "FAIL" : "ok  "}  ${name}${p.length ? `: ${p.join("; ")}` : ""}`);
  if (p.length) fail.push(`${name}: ${p.join("; ")}`);
}
if (fail.length) { for (const f of fail) console.log(`FAIL  ${f}`); process.exit(1); }
console.log(`${ids.length} record ids checked on ${screens.length} screens`);
console.log("RUN CHECKS OK");

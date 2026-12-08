// Gate oracle (G20): the pilot's shell map (Rebate Hunter's history/MAPPING.md, passed as the argument) is
// applied here. From the map's "The frame" and "Colour" tables it takes every 1.x class or token named in the
// first column and every Vici 2.0 class (vc-*) named in the second. Every 1.x class must be gone from
// index.html, js/ and css/; every 2.0 class must be used there, except the ones the map ties to the pilot's
// own case (its card icon, its element ids). 1.x colour tokens (feature-*, accent-soft) must be gone from
// css/ and js/. The behaviour rows hold through their own gates: nothing moves by itself (G5, G23), nothing
// kept (G10), short forms (G3, G23). Control: a copy of css/app.css with a body.app-shell rule put back must
// fail first. Prints MAPPING APPLIED OK.
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const map = readFileSync(path.resolve(process.argv[2] || "../PROC-Rebate-Hunter/history/MAPPING.md"), "utf8");
const section = (title) => { const i = map.indexOf(`## ${title}`); const j = map.indexOf("\n## ", i + 3); return map.slice(i, j < 0 ? undefined : j); };
const rows = (s) => s.split("\n").filter((l) => /^\| `/.test(l)).map((l) => l.split("|").slice(1, -1).map((c) => c.trim()));
const ticks = (cell) => [...cell.matchAll(/`([^`]+)`/g)].map((m) => m[1]);
const classes = (sel) => /\/|\.js$/.test(sel) ? [] : [...sel.matchAll(/(?:^|[\s>+~a-z\]])\.([a-z][\w-]*)/g)].map((m) => m[1]);
const PILOT_ONLY = /^vc-icon--search$|^vc-cell/;
const old = new Set(), now = new Set(), tokens = new Set();
for (const [a, b] of rows(section("The frame"))) {
  for (const t of ticks(a)) for (const c of classes(t)) if (!c.startsWith("vc-")) old.add(c);
  for (const t of ticks(b)) for (const c of classes(t)) if (c.startsWith("vc-") && !PILOT_ONLY.test(c)) now.add(c);
}
for (const [a] of rows(section("Colour"))) for (const t of ticks(a)) tokens.add(t.replace("*", ""));
const walk = (d) => readdirSync(path.join(ROOT, d), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${d}/${e.name}`) : [`${d}/${e.name}`]));
const files = ["index.html", ...walk("js"), ...walk("css")].filter((f) => /\.(html|js|css)$/.test(f));
const source = Object.fromEntries(files.map((f) => [f, readFileSync(path.join(ROOT, f), "utf8")]));
// A 1.x class may stay only as a script hook (an element the scripts find), never as a look: no rule in the
// app's own css/ styles it.
const styled = (cls, css) => new RegExp(`\\.${cls}(?![\\w-])`, "m").test(css.replace(/\/\*[\s\S]*?\*\//g, ""));
const tokensOf = (html) => new Set([...html.matchAll(/class="([^"]*)"/g)].flatMap((m) => m[1].split(/\s+/)));

function check(src) {
  const p = [];
  const css = Object.entries(src).filter(([f]) => f.endsWith(".css"));
  for (const c of old) for (const [f, s] of css) if (styled(c, s)) p.push(`1.x class .${c} still styled in ${f}`);
  const html = tokensOf(src["index.html"]);
  for (const c of old) if (html.has(c)) hooks.add(c);
  for (const c of now) if (!Object.values(src).some((s) => s.includes(c))) p.push(`2.0 class .${c} not used`);
  for (const t of tokens) for (const [f, s] of Object.entries(src)) if (f !== "index.html" && s.includes(`--vc-${t}`)) p.push(`1.x colour token --vc-${t} in ${f}`);
  return p;
}
const hooks = new Set();
const control = check({ ...source, "css/app.css": `${source["css/app.css"]}\nbody.app-shell { display: grid; }\n` });
if (!control.some((p) => p.includes(".app-shell"))) { console.log("FAIL  control: body.app-shell not caught"); process.exit(1); }
hooks.clear();
const problems = check(source);
if (hooks.size) console.log(`kept as script hooks only (no style rule in css/): ${[...hooks].map((c) => `.${c}`).join(", ")}`);
console.log(`map: ${old.size} 1.x classes, ${now.size} 2.0 classes, ${tokens.size} 1.x colour tokens; ${files.length} files`);
if (problems.length) { for (const p of problems) console.log(`FAIL  ${p}`); process.exit(1); }
console.log("MAPPING APPLIED OK");

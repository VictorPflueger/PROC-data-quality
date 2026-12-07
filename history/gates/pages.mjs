// Gate: Vici's check-page.mjs prints PAGE OK for every HTML file of the prototype (vici/ and history/ aside),
// run with the pinned ViciDesign checkout. Prints ALL PAGES OK.
import { readdirSync } from "node:fs";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const VICI = process.env.VICI_DIR || path.resolve(APP, "..", "ViciDesign");
const skip = new Set(["vici", "history", "node_modules", ".git", "tests"]);
const html = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
  if (skip.has(e.name)) return [];
  const f = path.join(dir, e.name);
  return e.isDirectory() ? html(f) : e.name.endsWith(".html") ? [path.relative(APP, f)] : [];
});
const pages = html(APP);
let bad = 0;
for (const p of pages) {
  const r = spawnSync("node", [path.join(VICI, "integrations/claude/skills/vici/scripts/check-page.mjs"), p], { cwd: APP, encoding: "utf8" });
  const out = r.stdout + r.stderr;
  const ok = r.status === 0 && /^PAGE OK$/m.test(out);
  if (!ok) { bad++; console.log(`--- ${p}\n${out}`); } else console.log(`${p}: PAGE OK`);
}
if (!pages.length || bad) { console.log(`${bad} of ${pages.length} pages failed`); process.exit(1); }
console.log(`ALL PAGES OK (${pages.length})`);

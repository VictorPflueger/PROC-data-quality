// Gate oracle (G12): no test was dropped or skipped to get green. Compares this tree with the base commit
// named in history/base.txt (2.2.0 on main, before the rebuild):
//   files   every test file of the base is still here, or renamed as RENAMED says, with its reason;
//   suites  every suite tests/run-all.mjs ran is still run (or renamed);
//   cases   every case of the presenter suite is still there, or replaced as REPLACED says, with its reason;
//   skips   no test file gains a skip (.skip(, .only(, a SKIP line, an early process.exit(0)) beyond the base's.
// Control: the same comparison against a tree with a file, a suite and a case removed must fail first.
// Prints TESTS KEPT OK.
import { execFileSync } from "node:child_process";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const BASE = readFileSync(path.join(ROOT, "history/base.txt"), "utf8").trim();
const git = (...a) => execFileSync("git", a, { cwd: ROOT, encoding: "utf8" });
const RENAMED = { "tests/hexagon.mjs": { to: "tests/shape.mjs", why: "Vici 2.0 drops the hexagon cell; the same suite now holds square corners (V12)" } };
const SUITE_RENAMED = { hexagon: "shape" };
const REPLACED = { "presenter:play": { by: "presenter:advance", why: "Play is removed on purpose (nothing moves on by itself); advance proves no step moves and the keys and clicks do" } };

const was = {
  files: git("ls-tree", "-r", "--name-only", BASE, "tests").split("\n").filter(Boolean),
  read: (f) => { try { return git("show", `${BASE}:${f}`); } catch { return ""; } }
};
const now = {
  files: (function walk(d) { return readdirSync(path.join(ROOT, d), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${d}/${e.name}`) : [`${d}/${e.name}`])); })("tests"),
  read: (f) => (existsSync(path.join(ROOT, f)) ? readFileSync(path.join(ROOT, f), "utf8") : "")
};
const suites = (src) => [...src.matchAll(/\{ id: "([a-z_-]+)"/g)].map((m) => m[1]);
const cases = (src) => { const m = /const CASES = \[([^\]]*)\]/.exec(src); return m ? [...m[1].matchAll(/"([a-z]+)"/g)].map((x) => `presenter:${x[1]}`) : []; };
const SKIP = /\.(skip|only)\(|^\s*\/\/\s*SKIP|^\s*console\.log\(["'`]SKIP|process\.exit\(0\)/gm;

function compare(base, head) {
  const problems = [];
  for (const f of base.files) {
    const to = RENAMED[f]?.to || f;
    if (!head.files.includes(to)) problems.push(`file removed: ${f}`);
  }
  const hs = suites(head.read("tests/run-all.mjs"));
  for (const s of suites(base.read("tests/run-all.mjs"))) if (!hs.includes(SUITE_RENAMED[s] || s)) problems.push(`suite dropped: ${s}`);
  const hc = cases(head.read("tests/presenter.mjs"));
  for (const c of cases(base.read("tests/presenter.mjs"))) if (!hc.includes(REPLACED[c]?.by || c)) problems.push(`case dropped: ${c}`);
  for (const f of base.files.filter((x) => x.endsWith(".mjs"))) {
    const to = RENAMED[f]?.to || f;
    const b = (base.read(f).match(SKIP) || []).length, h = (head.read(to).match(SKIP) || []).length;
    if (h > b) problems.push(`skips added in ${to}: ${b} to ${h}`);
  }
  return problems;
}

// Control: drop a file, a suite and a case from the head; the comparison must catch all three.
const planted = {
  files: now.files.filter((f) => f !== "tests/engine.mjs"),
  read: (f) => f === "tests/run-all.mjs" ? now.read(f).replace(/\{ id: "vat"[^\n]*\n/, "") : f === "tests/presenter.mjs" ? now.read(f).replace('"lean", ', "") : now.read(f)
};
const caught = compare(was, planted);
if (!["file removed: tests/engine.mjs", "suite dropped: vat", "case dropped: presenter:lean"].every((p) => caught.includes(p))) {
  console.log(`FAIL  control not caught: ${caught.join(" | ") || "nothing"}`); process.exit(1);
}
const problems = compare(was, now);
console.log(`base ${BASE.slice(0, 7)}: ${was.files.length} test files, ${suites(was.read("tests/run-all.mjs")).length} suites, ${cases(was.read("tests/presenter.mjs")).length} presenter cases`);
for (const [f, r] of Object.entries(RENAMED)) console.log(`renamed ${f} to ${r.to}: ${r.why}`);
for (const [c, r] of Object.entries(REPLACED)) console.log(`replaced ${c} by ${r.by}: ${r.why}`);
if (problems.length) { for (const p of problems) console.log(`FAIL  ${p}`); process.exit(1); }
console.log("TESTS KEPT OK");

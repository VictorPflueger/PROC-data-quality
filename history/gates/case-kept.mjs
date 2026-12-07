// Gate: the case is unchanged. The world, the cases, their frozen reference figures and their scripts, and the
// engine, rules, tools, figure audit and agent are byte for byte what main had, so every figure is the engine's as
// before; and every test file main had is still there. Prints CASE KEPT.
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const BASE = process.env.CASE_BASE || "origin/main";
const git = (...a) => execFileSync("git", ["-C", APP, ...a], { encoding: "utf8" });
const kept = ["data", "tools", "js/engine.js", "js/history.js", "js/fixpaths.js", "js/figures.js", "js/rules.js", "js/tools.js",
  "js/vat.js", "js/schemas.js", "js/validate.js", "js/erp.js", "js/world_check.js", "js/sim_check.js", "js/vat_check.js", "js/audit.js",
  "js/agent.js", "js/prompt.js", "js/anthropic.js", "js/sse.js", "js/cost.js", "js/estimate.js", "js/payoff.js", "js/params.js", "tests/lib/expected.mjs"];
const changed = git("diff", "--name-only", BASE, "--", ...kept).trim();
const fail = [];
if (changed) fail.push(`changed since ${BASE}:\n${changed}`);
const before = git("ls-tree", "-r", "--name-only", BASE, "--", "tests").trim().split("\n");
const now = git("ls-files", "--", "tests").trim().split("\n");
const gone = before.filter((f) => !now.includes(f));
if (gone.length) fail.push(`test files removed: ${gone.join(", ")}`);
if (fail.length) { console.log(fail.join("\n")); process.exit(1); }
console.log(`${kept.length} paths unchanged; ${before.length} test files kept\nCASE KEPT`);

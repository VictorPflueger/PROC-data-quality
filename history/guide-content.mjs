// Gate oracle (G7): the guide opens on start, has one table row per key figure (its name as on screen, what
// it measures, its value) and ends in a presenter's script of three to seven timed steps. The checks live in
// the presenter suite's "guide" case (tests/presenter.mjs), which opens the page in Chromium as a new tab and
// reads the guide's chapters; this oracle runs that case and requires each of its named results, so a case
// that lost a check fails here too. Prints GUIDE CONTENT OK.
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
let out = "";
try { out = execFileSync(process.execPath, ["tests/presenter.mjs", "guide"], { cwd: ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }); }
catch (e) { out = String(e.stdout || "") + String(e.stderr || ""); }
const NEED = [
  "1920: the guide opens by itself on a new tab", "1280: the guide opens by itself on a new tab",
  "How it works has a row for each key figure: what it measures and its value in the case",
  "the talk track has three to seven steps, each with its time",
  "Vici's check-guide-render.mjs passes against the page"
];
const missing = NEED.filter((n) => !new RegExp(`^\\s+ok\\s+${n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "m").test(out));
console.log(out.split("\n").filter((l) => /^(PASS|FAIL)|^\s+(ok|FAIL)/.test(l)).join("\n"));
if (missing.length || !/PRESENTER GUIDE OK/.test(out)) { for (const m of missing) console.log(`FAIL  missing: ${m}`); process.exit(1); }
console.log("GUIDE CONTENT OK");

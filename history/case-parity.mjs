// Gate oracle (G9): the case is unchanged. Runs every case's script in Node, through the engine and tools,
// once on main as it was before the rebuild (history/base.txt, checked out in a temporary worktree) and once
// on this tree, with the same scripted person on each decision path (the recommendation, every fix path,
// accepting the risk). Compares the engine's figures (scan, alert, every option's figures, fix paths) and
// the figures the report states (every number and amount in its markdown), case by case and path by path.
// The page plays in English only, so "every language" is English. Control: a run whose figures are nudged
// by one must be caught first. Prints CASE UNCHANGED OK.
import { execFileSync } from "node:child_process";
import { readFileSync, rmSync, existsSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const BASE = readFileSync(path.join(ROOT, "history/base.txt"), "utf8").trim();
const WT = path.join(os.tmpdir(), `dq-case-base-${process.pid}`);
const git = (...a) => execFileSync("git", a, { cwd: ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
git("worktree", "add", "--detach", WT, BASE);
const cleanup = () => { try { git("worktree", "remove", "--force", WT); } catch { if (existsSync(WT)) rmSync(WT, { recursive: true, force: true }); } };

const NUM = /€\s?[\d,]+(?:\.\d+)?|\b\d[\d,]*(?:\.\d+)?%?/g;
async function capture(root) {
  const { expectedRun } = await import(pathToFileURL(path.join(root, "tests/lib/expected.mjs")).href);
  const { loadData } = await import(pathToFileURL(path.join(root, "tests/lib/turns.mjs")).href);
  const data = await loadData();
  const out = {};
  for (const sc of data.SCENARIOS) {
    const first = await expectedRun(sc.id);
    const paths = ["recommended", ...first.options.options.map((o) => o.id)];
    for (const p of paths) {
      const decide = (o) => [{ options_seq: o.options_seq, option_id: p === "recommended" ? o.recommended : p, decision: "approved", ...(p === "nothing" ? { note: "Lower priority this quarter." } : {}) }];
      const r = p === "recommended" ? first : await expectedRun(sc.id, { decide });
      out[`${sc.id} ${p}`] = {
        scan: r.scan, alert: r.alert, fixPaths: r.fixPaths,
        options: r.options.options.map((o) => ({ id: o.id, figures: o.figures, recommended: o.id === r.options.recommended })),
        report: (String(r.report?.markdown || "").match(NUM) || []).sort()
      };
    }
  }
  return out;
}
const diff = (a, b) => Object.keys({ ...a, ...b }).filter((k) => JSON.stringify(a[k]) !== JSON.stringify(b[k]));
try {
  const before = await capture(WT);
  const after = await capture(ROOT);
  const key = Object.keys(before)[0];
  const nudged = structuredClone(before);
  const f = nudged[key].options[0].figures; const k = Object.keys(f).find((x) => typeof f[x] === "number"); f[k] += 1;
  if (!diff(before, nudged).length) { console.log("FAIL  control: a nudged figure was not caught"); process.exitCode = 1; }
  else {
    const changed = diff(before, after);
    console.log(`${Object.keys(before).length} runs compared (cases × decision paths) against ${BASE.slice(0, 7)}`);
    for (const c of changed) {
      for (const part of ["scan", "alert", "fixPaths", "options", "report"]) if (JSON.stringify(before[c]?.[part]) !== JSON.stringify(after[c]?.[part])) console.log(`FAIL  ${c}: ${part} differs\n      before ${JSON.stringify(before[c]?.[part]).slice(0, 300)}\n      after  ${JSON.stringify(after[c]?.[part]).slice(0, 300)}`);
    }
    if (changed.length) process.exitCode = 1; else console.log("CASE UNCHANGED OK");
  }
} finally { cleanup(); }

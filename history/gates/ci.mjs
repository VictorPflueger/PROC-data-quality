// Gate: every check run on the pull request's head commit has completed with success (or skipped/neutral), and there
// is at least one. Needs the gh CLI. Usage: node history/gates/ci.mjs [branch]. Prints CI GREEN.
import { execFileSync } from "node:child_process";
const REPO = "VictorPflueger/PROC-data-quality";
const BRANCH = process.argv[2] || "claude/project-thread-3ucfin";
const gh = (p) => JSON.parse(execFileSync("gh", ["api", p], { encoding: "utf8" }));
const sha = gh(`repos/${REPO}/commits/${BRANCH}`).sha;
const local = execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim();
const runs = gh(`repos/${REPO}/commits/${sha}/check-runs?per_page=100`).check_runs;
const bad = runs.filter((r) => r.status !== "completed" || !["success", "skipped", "neutral"].includes(r.conclusion));
if (sha !== local) { console.log(`remote ${BRANCH} is ${sha}, local HEAD ${local}`); process.exit(1); }
if (!runs.length || bad.length) { console.log(`${runs.length} runs; not green: ${bad.map((r) => `${r.name} ${r.status}/${r.conclusion}`).join(", ")}`); process.exit(1); }
console.log(`${runs.length} check runs green on ${sha.slice(0, 7)}: ${runs.map((r) => r.name).join(", ")}\nCI GREEN`);

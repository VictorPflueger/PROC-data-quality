// Gate oracle (G17): every CI check on the pull request's head is green. Finds the open pull request of
// this branch on GitHub (gh api, REST), reads the check runs of its head commit and requires at least one,
// every one completed, and each one success, neutral or skipped. Also requires that head to be this
// checkout's HEAD, so the green belongs to what was tested here. Prints CI GREEN OK.
import { execFileSync } from "node:child_process";
const REPO = "VictorPflueger/PROC-data-quality";
const sh = (cmd, args) => execFileSync(cmd, args, { encoding: "utf8" }).trim();
const branch = sh("git", ["rev-parse", "--abbrev-ref", "HEAD"]);
const head = sh("git", ["rev-parse", "HEAD"]);
const prs = JSON.parse(sh("gh", ["api", `repos/${REPO}/pulls?head=VictorPflueger:${branch}&state=all&per_page=100`]));
const pr = prs.find((p) => p.state === "open") || prs[0];
if (!pr) { console.log(`FAIL  no pull request for ${branch}`); process.exit(1); }
if (pr.head.sha !== head) { console.log(`FAIL  PR #${pr.number} head ${pr.head.sha.slice(0, 7)} is not this checkout's HEAD ${head.slice(0, 7)}`); process.exit(1); }
const runs = JSON.parse(sh("gh", ["api", `repos/${REPO}/commits/${head}/check-runs?per_page=100`])).check_runs;
for (const r of runs) console.log(`${r.status === "completed" ? r.conclusion : r.status}  ${r.name}`);
const bad = runs.filter((r) => r.status !== "completed" || !["success", "neutral", "skipped"].includes(r.conclusion));
if (!runs.length || bad.length) { console.log(`FAIL  PR #${pr.number}: ${runs.length ? `${bad.length} of ${runs.length} checks not green` : "no checks"}`); process.exit(1); }
console.log(`PR #${pr.number} at ${head.slice(0, 7)}: ${runs.length} checks green`);
console.log("CI GREEN OK");

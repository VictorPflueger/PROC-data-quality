// Gate oracle (G13): README, DESIGN.md and every DEMO_SCRIPT* describe the 2.0 page and name the new major
// version, which is greater than the base's (history/base.txt). Per document: the version string of the
// page (js/config.js APP.version) appears; its major is above the base README's; Play appears only as
// removed ("no Play", "Play ... gone", "cut ... Play"); the document names Vici 2.0's screen (exhibit, key
// figures, decision bar or "Your turn"). Control: a copy of the README with the version taken back to the
// base's and a "press Play" line must fail first. Prints DOCS VERSION OK.
import { execFileSync } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const BASE = readFileSync(path.join(ROOT, "history/base.txt"), "utf8").trim();
const baseReadme = execFileSync("git", ["show", `${BASE}:README.md`], { cwd: ROOT, encoding: "utf8" });
const baseVersion = /version (\d+)\.(\d+)\.(\d+)/.exec(baseReadme);
const version = /version:\s*"(\d+\.\d+\.\d+)"/.exec(readFileSync(path.join(ROOT, "js/config.js"), "utf8"))?.[1];
const docs = ["README.md", "DESIGN.md", ...readdirSync(ROOT).filter((f) => /^DEMO_SCRIPT.*\.md$/.test(f))];

function problems(name, text) {
  const out = [];
  if (!version) return ["no APP.version in js/config.js"];
  if (!text.includes(version)) out.push(`${name} does not name ${version}`);
  for (const line of text.split("\n")) {
    if (/\bPlay\b/.test(line) && !/(no Play|Play[^.]*\b(gone|removed|cut)|\bcut\b[^\n]*Play|without Play|Play walk|replaced Play)/i.test(line)) out.push(`${name} describes Play: "${line.trim().slice(0, 90)}"`);
  }
  if (!/exhibit|key figures|decision bar|Your turn/i.test(text)) out.push(`${name} does not describe the 2.0 screen`);
  return out;
}
if (!baseVersion || Number(version?.split(".")[0]) <= Number(baseVersion[1])) { console.log(`FAIL  ${version} is not a new major over the base's ${baseVersion?.[0]}`); process.exit(1); }
const readme = readFileSync(path.join(ROOT, "README.md"), "utf8");
const control = problems("control", readme.replaceAll(version, `${baseVersion[1]}.${baseVersion[2]}.${baseVersion[3]}`) + "\nPress Play to watch the agent.\n");
if (control.length < 2) { console.log(`FAIL  control not caught: ${control.join(" | ")}`); process.exit(1); }
const all = docs.flatMap((d) => problems(d, readFileSync(path.join(ROOT, d), "utf8")));
console.log(`base ${baseVersion[0]}, now ${version}; checked ${docs.join(", ")}`);
if (all.length) { for (const p of all) console.log(`FAIL  ${p}`); process.exit(1); }
console.log("DOCS VERSION OK");

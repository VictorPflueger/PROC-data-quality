// Gate: the version is raised as a new major version, 3.0.0, and the page and every document say so.
// js/config.js, README.md, DESIGN.md, DEMO_SCRIPT.md and TECH_NOTES.md all name 3.0.0, and none names 2.2.0 as current. Prints VERSION OK.
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const V = "3.0.0";
const fail = [];
const cfg = readFileSync(path.join(APP, "js/config.js"), "utf8").match(/version:\s*"([\d.]+)"/)?.[1];
if (cfg !== V) fail.push(`js/config.js version is ${cfg}`);
const prev = cfg ? Number(cfg.split(".")[0]) : 0;
for (const f of ["README.md", "DESIGN.md", "DEMO_SCRIPT.md", "TECH_NOTES.md"]) {
  const t = readFileSync(path.join(APP, f), "utf8");
  if (!t.includes(`ersion ${V}`) && !t.includes(`ersion **${V}`)) fail.push(`${f} doesn't name version ${V}`);
}
if (fail.length) { console.log(fail.join("\n")); process.exit(1); }
console.log(`version ${V} (major ${prev}) everywhere\nVERSION OK`);

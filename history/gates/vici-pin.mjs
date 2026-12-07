// Gate: vici/ is Vici 2.0's dist/ and assets/ (and LICENSE), unchanged, from the one pinned ViciDesign commit.
// Needs ViciDesign checked out next to this repository (or VICI_DIR) at the pin. Prints VICI PIN OK.
import { readdirSync, readFileSync, existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
const PIN = "bc5a0e6c168528a2f8efdf2c28bbffa9fde5f235";
const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const VICI = process.env.VICI_DIR || path.resolve(APP, "..", "ViciDesign");
const fail = [];
const head = execFileSync("git", ["-C", VICI, "rev-parse", "HEAD"], { encoding: "utf8" }).trim();
if (head !== PIN) fail.push(`ViciDesign checkout is at ${head}, not the pin ${PIN}`);
const files = (dir, base = dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
  const f = path.join(dir, e.name);
  return e.isDirectory() ? files(f, base) : [path.relative(base, f).split(path.sep).join("/")];
});
const theirs = [...files(path.join(VICI, "dist")).map((f) => `dist/${f}`), ...files(path.join(VICI, "assets")).map((f) => `assets/${f}`), "LICENSE"];
const ours = files(path.join(APP, "vici")).filter((f) => f !== "README.md");
for (const f of theirs) if (!ours.includes(f)) fail.push(`missing from vici/: ${f}`);
for (const f of ours) if (!theirs.includes(f)) fail.push(`not from Vici: vici/${f}`);
for (const f of ours.filter((f) => theirs.includes(f))) if (!readFileSync(path.join(APP, "vici", f)).equals(readFileSync(path.join(VICI, f)))) fail.push(`changed: vici/${f}`);
const readme = readFileSync(path.join(APP, "vici/README.md"), "utf8");
if (!readme.includes(PIN)) fail.push("vici/README.md doesn't name the pin");
const wf = path.join(APP, ".github/workflows/tests.yml");
if (existsSync(wf) && !readFileSync(wf, "utf8").includes(PIN.slice(0, 7))) fail.push("tests.yml doesn't check ViciDesign out at the pin");
if (JSON.parse(readFileSync(path.join(APP, "vici/dist/tokens.json"), "utf8")).version !== "2.0.0") fail.push("vici/dist/tokens.json is not 2.0.0");
if (fail.length) { console.log(fail.join("\n")); process.exit(1); }
console.log(`${ours.length} files equal ViciDesign ${PIN.slice(0, 7)}\nVICI PIN OK`);

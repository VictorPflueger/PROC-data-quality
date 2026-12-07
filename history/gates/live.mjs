// Gate: the live site serves version 3.0.0 of main. Fetches the live js/config.js and compares it with origin/main's,
// then runs the prototype's own live-site check. Prints LIVE 3.0.0 OK.
import { execFileSync, spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const URL_ = "https://victorpflueger.github.io/PROC-data-quality/";
const live = await (await fetch(`${URL_}js/config.js?nocache=${Date.now()}`)).text();
const main = execFileSync("git", ["-C", APP, "show", "origin/main:js/config.js"], { encoding: "utf8" });
const v = live.match(/version:\s*"([\d.]+)"/)?.[1];
if (live !== main || v !== "3.0.0") { console.log(`live config.js version ${v}; equals origin/main: ${live === main}`); process.exit(1); }
const r = spawnSync("node", ["tests/live_site.mjs", URL_], { cwd: APP, encoding: "utf8", timeout: 900000 });
const out = r.stdout + r.stderr;
if (r.status !== 0 || !/LIVE SITE OK/.test(out)) { console.log(out.slice(-2000)); process.exit(1); }
console.log("LIVE 3.0.0 OK");

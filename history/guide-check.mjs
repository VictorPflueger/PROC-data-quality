// Gate oracle (G4): Vici's browser test of the guide (ViciDesign scripts/check-guide-render.mjs) passes.
// The page's modules do not run from a file, so it serves the checkout over http on 127.0.0.1 and passes
// the address, as Vici's script asks for a prototype served over http. Prints the script's own result,
// GUIDE BEHAVIOUR OK, and fails with its exit code.
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const VICI = process.env.VICI_DIR || path.resolve(APP, "..", "ViciDesign");
const { serveStatic } = await import(pathToFileURL(path.join(APP, "tests/lib/harness.mjs")).href);
const server = await serveStatic(APP, 8000 + Math.floor(Math.random() * 900));
const r = await new Promise((resolve) => {
  import("node:child_process").then(({ spawn }) => {
    const ch = spawn(process.execPath, [path.join(VICI, "scripts", "check-guide-render.mjs"), server.base], { cwd: VICI });
    let out = "";
    ch.stdout.on("data", (d) => { out += d; }); ch.stderr.on("data", (d) => { out += d; });
    ch.on("close", (status) => resolve({ status, out }));
  });
});
await server.close();
process.stdout.write(r.out);
process.exit(r.status ?? 1);

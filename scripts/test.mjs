// Bundles each test with esbuild (so source imports resolve as in the
// extension build), then runs them with Node's test runner.
import { build } from "esbuild";
import { readdirSync, rmSync } from "node:fs";
import { spawnSync } from "node:child_process";

const files = readdirSync("test").filter((f) => f.endsWith(".test.ts"));
rmSync(".test-out", { recursive: true, force: true });
await build({
  entryPoints: files.map((f) => `test/${f}`),
  bundle: true,
  platform: "node",
  format: "esm",
  outdir: ".test-out",
  outExtension: { ".js": ".mjs" },
  logLevel: "warning",
});
const run = spawnSync("node", ["--test", ...files.map((f) => `.test-out/${f.replace(".ts", ".mjs")}`)], { stdio: "inherit" });
rmSync(".test-out", { recursive: true, force: true });
process.exit(run.status ?? 1);

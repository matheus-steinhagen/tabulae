// Transpila src/, tests/ e bench/ para .build/, sem empacotar (D-001):
// o Node 22 do Ubuntu não roda TypeScript direto.
import { build } from "esbuild";
import { readdirSync, statSync, rmSync } from "node:fs";
import { join } from "node:path";

const roots = ["src", "tests", "bench"];
const files = [];
const walk = (dir) => {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) walk(path);
    else if (path.endsWith(".ts")) files.push(path);
  }
};
roots.forEach(walk);
rmSync(".build", { recursive: true, force: true });
await build({ entryPoints: files, outdir: ".build", outbase: ".", format: "esm", platform: "node", target: "node22", sourcemap: "inline", logLevel: "warning" });

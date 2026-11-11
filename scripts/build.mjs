// Empacota o plugin e a sondagem para o Obsidian (D-010): main.js CommonJS,
// com obsidian, electron e os módulos do Node como externos; o locale entra
// no pacote. Saída: dist/tabulae/ e dist/tabulae-sondagem/.
import { build } from "esbuild";
import { builtinModules } from "node:module";
import { cpSync, mkdirSync, rmSync } from "node:fs";

const external = ["obsidian", "electron", ...builtinModules, ...builtinModules.map((m) => `node:${m}`)];
const common = { bundle: true, format: "cjs", platform: "node", target: "es2022", external, logLevel: "warning", sourcemap: "inline" };

rmSync("dist", { recursive: true, force: true });
for (const [entry, out, manifest, styles] of [
  ["src/plugin/main.ts", "dist/tabulae", "manifest.json", "styles.css"],
  ["src/probe/main.ts", "dist/tabulae-sondagem", "probe/manifest.json", null],
]) {
  mkdirSync(out, { recursive: true });
  await build({ ...common, entryPoints: [entry], outfile: `${out}/main.js` });
  cpSync(manifest, `${out}/manifest.json`);
  if (styles) cpSync(styles, `${out}/styles.css`);
}

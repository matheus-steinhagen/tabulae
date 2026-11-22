// Empacota o plugin para o Obsidian (D-010): main.js CommonJS, com obsidian,
// electron e os módulos do Node como externos; o locale entra no pacote.
// Saída: dist/tabulae/. A sondagem foi apagada depois da F-06 (D-075).
import { build } from "esbuild";
import { builtinModules } from "node:module";
import { cpSync, mkdirSync, rmSync } from "node:fs";

const external = ["obsidian", "electron", ...builtinModules, ...builtinModules.map((m) => `node:${m}`)];
const common = { bundle: true, format: "cjs", platform: "node", target: "es2022", external, logLevel: "warning", sourcemap: "inline" };

rmSync("dist", { recursive: true, force: true });
const out = "dist/tabulae";
mkdirSync(out, { recursive: true });
await build({ ...common, entryPoints: ["src/plugin/main.ts"], outfile: `${out}/main.js` });
cpSync("manifest.json", `${out}/manifest.json`);
cpSync("styles.css", `${out}/styles.css`);

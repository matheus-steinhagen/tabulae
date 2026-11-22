// Empacota o plugin para o Obsidian (D-084): main.js CommonJS, minificado e sem
// o mapa, com o obsidian como externo; o locale entra no pacote. A plataforma é
// a do navegador: um módulo do Node quebra o build, porque o plugin roda também
// no celular (DEC-80).
// Saída: dist/tabulae/.
import { build } from "esbuild";
import { cpSync, mkdirSync, rmSync } from "node:fs";

const common = { bundle: true, format: "cjs", platform: "browser", target: "es2022", external: ["obsidian"], logLevel: "warning", minify: true };

rmSync("dist", { recursive: true, force: true });
const out = "dist/tabulae";
mkdirSync(out, { recursive: true });
await build({ ...common, entryPoints: ["src/ui/main.ts"], outfile: `${out}/main.js` });
cpSync("manifest.json", `${out}/manifest.json`);
cpSync("styles.css", `${out}/styles.css`);

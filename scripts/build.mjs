// Empacota o plugin para o Obsidian (D-084): main.js CommonJS, minificado e sem
// o mapa, com o obsidian como externo; o locale entra no pacote. A plataforma é
// a do navegador: um módulo do Node quebra o build, porque o plugin roda também
// no celular (DEC-80). O styles.css sai minificado; o da raiz fica legível.
// Os textos de ajuda das funções do HyperFormula (functionMetadata/categories)
// entram vazios: só getAvailableFunctions e getFunctionDetails os leem, e o
// plugin não chama nenhum dos dois; o cálculo não muda (a bateria confere).
// Saída: dist/tabulae/.
import { build } from "esbuild";
import { cpSync, mkdirSync, readFileSync, rmSync } from "node:fs";

const noFunctionDocs = {
  name: "no-function-docs",
  setup(b) {
    b.onLoad({ filter: /hyperformula[\\/]es[\\/]interpreter[\\/]functionMetadata[\\/]categories[\\/].*\.mjs$/ }, (args) => {
      const name = /export const (\w+)/.exec(readFileSync(args.path, "utf8"))[1];
      return { contents: `export const ${name} = {};`, loader: "js" };
    });
  },
};

const common = { bundle: true, platform: "browser", target: "es2022", logLevel: "warning", minify: true };

rmSync("dist", { recursive: true, force: true });
const out = "dist/tabulae";
mkdirSync(out, { recursive: true });
await build({ ...common, format: "cjs", external: ["obsidian"], plugins: [noFunctionDocs], entryPoints: ["src/ui/main.ts"], outfile: `${out}/main.js` });
await build({ ...common, entryPoints: ["styles.css"], outfile: `${out}/styles.css` });
cpSync("manifest.json", `${out}/manifest.json`);

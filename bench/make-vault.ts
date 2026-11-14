/**
 * bench/make-vault.ts
 *
 * O QUE É
 * Monta a vault de teste da fase 2: uma pasta nova na pasta pessoal, com os
 * CSVs inventados, uma nota com links e os dois plugins ligados só nela.
 *
 * POR QUE EXISTE
 * O plugin nunca é instalado na vault real (CLAUDE.md, regra 9; D-015). A
 * pasta fica na pasta pessoal porque o Flatpak do Obsidian só vê a $HOME.
 *
 * CONTRATO
 * - node .build/bench/make-vault.js → monta uma vault nova e imprime o
 *   caminho; node .build/bench/make-vault.js <vault> só recopia os plugins
 *   de dist/ para uma vault de teste já montada (depois de um build novo),
 *   e acrescenta o Discos.csv com as capas em capas/ quando ele falta.
 * - A vault nova tem os gastos, os livros, o CSV largo e os discos (com as
 *   capas inventadas, para a imagem e as visualizações, P-27).
 * - Os plugins entram como cópias de dist/ (rodar npm run build antes).
 * - Escreve o marcador .tabulae-vault-de-teste: com ele, o plugin guarda
 *   o estado do incisa em <vault>/.incisa-state, nunca no estado real.
 * - Escreve .obsidian/community-plugins.json; não toca na configuração
 *   global do Obsidian (obsidian.json).
 *
 * DEPENDÊNCIAS
 * Pode importar: nenhum módulo de src/ (usa bench/data)
 * Não pode importar: obsidian
 *
 * TESTES
 * Sem teste automático: conferido abrindo a vault (aceite da fase 2).
 *
 * REFERÊNCIAS
 * Especificação, seções 2.8 e 2.10. D-015.
 *
 * NOTAS PARA IA
 * O nome da pasta começa com tabulae-vault- para ser fácil de achar e
 * apagar; nada aqui apaga uma vault antiga.
 *
 * DIÁRIO DE DECISÕES
 * L-01 (2026-11-11): cópias e não links simbólicos. Por quê: o
 *   onExternalSettingsChange da sondagem depende de o Obsidian vigiar a
 *   pasta do plugin, e um link simbólico poria o data.json em dist/ e
 *   poderia esconder o evento. Status: ativa.
 */

import { cpSync, existsSync, mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join, resolve } from "node:path";
import { booksCsv, DISCS, discsCsv, expensesCsv, png, wideCsv } from "./data.js";

const dist = resolve("dist");
for (const id of ["tabulae", "tabulae-sondagem"]) {
  if (!existsSync(join(dist, id, "main.js"))) throw new Error(`falta ${id}: rode npm run build`);
}
const ids = ["tabulae", "tabulae-sondagem"];

function copyPlugins(vault: string): void {
  const plugins = join(vault, ".obsidian", "plugins");
  for (const id of ids) {
    mkdirSync(join(plugins, id), { recursive: true });
    for (const file of ["main.js", "manifest.json", "styles.css"]) {
      if (existsSync(join(dist, id, file))) cpSync(join(dist, id, file), join(plugins, id, file));
    }
  }
}

/** Os discos com as capas inventadas (as visualizações do Bases, P-27; a imagem, D-051). */
function writeDiscs(vault: string): void {
  mkdirSync(join(vault, "capas"), { recursive: true });
  DISCS.forEach((d, i) => {
    if (i !== 5) writeFileSync(join(vault, "capas", `${d.name.toLowerCase().replace(/ /g, "-")}.png`), png(i % 2 ? 240 : 320, i % 2 ? 320 : 240, d.color));
  });
  writeFileSync(join(vault, "Discos.csv"), discsCsv());
}

const existing = process.argv[2];
if (existing) {
  if (!existsSync(join(existing, "Leia-me.md")) || !existsSync(join(existing, ".obsidian", "plugins", "tabulae"))) {
    throw new Error(`${existing} não parece uma vault de teste montada por este script`);
  }
  if (!existsSync(join(existing, "Discos.csv"))) writeDiscs(existing);
  copyPlugins(existing);
  console.log(existing);
} else {
  const vault = mkdtempSync(join(homedir(), "tabulae-vault-"));
  for (const size of [50, 1000, 5000, 30000]) writeFileSync(join(vault, `Gastos-${size}.csv`), expensesCsv(size));
  writeFileSync(join(vault, "Livros.csv"), booksCsv());
  writeFileSync(join(vault, "Largo.csv"), wideCsv(100, 200));
  writeDiscs(vault);
  writeFileSync(
    join(vault, "Leia-me.md"),
    [
      "# Vault de teste do tabulae",
      "",
      "Dados inventados. Links para a sondagem (passar o mouse e clicar):",
      "",
      "- [[Livros.csv]]",
      "- [[Livros.csv#visualizacao-teste]]",
      "- [[Gastos-50.csv]]",
      "",
    ].join("\n"),
  );
  writeFileSync(join(vault, ".tabulae-vault-de-teste"), "vault de teste: o incisa do plugin guarda o estado em .incisa-state (D-015)\n");
  copyPlugins(vault);
  writeFileSync(join(vault, ".obsidian", "community-plugins.json"), JSON.stringify(ids) + "\n");
  console.log(vault);
}

/**
 * src/plugin/image.ts
 *
 * O QUE É
 * Desenha a imagem de um valor (view/image) na tela: acha o arquivo pelo
 * link do Obsidian e põe um <img> na célula da tabela, ou o fundo da capa
 * de um cartão.
 *
 * POR QUE EXISTE
 * A imagem se comporta como no Bases (DEC-54): o arquivo é achado pela
 * regra de links do Obsidian (que é soberano nos links), só as extensões de
 * imagem contam, e a URL é carregada como está.
 *
 * CONTRATO
 * - renderImage(app, el, fonte, origem) põe em el um <img> com a imagem
 *   (o image() do Bases na tabela) ou não põe nada, quando o arquivo não
 *   existe ou não é imagem; origem é o caminho de onde o link é procurado
 *   ("" na tabela, como o Bases).
 * - paintCover(app, el, fonte, origem, caber) pinta el com a imagem de fundo
 *   (cover, ou contain com caber) ou com a cor (a capa do Bases).
 *
 * DEPENDÊNCIAS
 * Pode importar: view/image
 * Não pode importar: core/csvSession
 *
 * TESTES
 * Sem teste automático (DOM do Obsidian); as regras estão em
 * tests/image.test.ts.
 *
 * REFERÊNCIAS
 * D-051.
 *
 * NOTAS PARA IA
 * file:/// só vale no desktop, pelo resourcePathPrefix, como no Bases.
 *
 * DIÁRIO DE DECISÕES
 * Nenhuma decisão local.
 */

import { Platform, type App } from "obsidian";
import { isImagePath, type ImageSource } from "../view/image.js";

function sourceUrl(app: App, source: ImageSource, origin: string): string | null {
  switch (source.kind) {
    case "vault": {
      const file = app.metadataCache.getFirstLinkpathDest(source.path, origin);
      return file && isImagePath(file.path) ? app.vault.getResourcePath(file) : null;
    }
    case "file":
      return Platform.isDesktopApp ? Platform.resourcePathPrefix + source.url.substring(8) : null;
    case "url":
      return source.url;
    default:
      return null;
  }
}

export function renderImage(app: App, el: HTMLElement, source: ImageSource, origin: string): void {
  const url = sourceUrl(app, source, origin);
  if (url === null) return;
  el.createEl("img", { cls: "tabulae-image", attr: { src: url, alt: "", loading: "lazy" } });
}

export function paintCover(app: App, el: HTMLElement, source: ImageSource, origin: string, contain: boolean): void {
  const url = source.kind === "color" ? null : sourceUrl(app, source, origin);
  el.style.backgroundColor = source.kind === "color" ? source.color : "";
  el.style.backgroundImage = url ? `url("${url.replace(/"/g, "%22")}")` : "";
  el.style.backgroundSize = contain ? "contain" : "cover";
}

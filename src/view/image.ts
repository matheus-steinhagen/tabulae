/**
 * src/view/image.ts
 *
 * O QUE É
 * As regras puras de achar a imagem a partir de um valor: o texto de uma
 * célula (ou o resultado de IMAGEM) vira um arquivo da vault a procurar, uma
 * URL, ou uma cor, como o Bases faz.
 *
 * POR QUE EXISTE
 * A imagem se comporta exatamente como no Bases, sem nada inventado
 * (DEC-54). As regras foram lidas no código do Obsidian 1.14.5: a função
 * image() da tabela e a capa dos cartões e do kanban têm regras um pouco
 * diferentes, e as duas são copiadas aqui. Ficam fora do DOM para serem
 * testadas; achar o arquivo pelo link é do Obsidian (plugin/image).
 *
 * CONTRATO
 * - IMAGE_EXTENSIONS: as extensões que o Obsidian mostra como imagem.
 * - formulaImage(texto) é a regra do image() do Bases na tabela: um link
 *   [[alvo|apelido]] (ou ![[…]]) é o arquivo alvo; um texto que começa com
 *   ./ ou ../, ou que não tem ":", é um caminho a procurar na vault; o resto
 *   é uma URL, usada como está. Vazio dá null.
 * - coverImage(valor) é a regra da capa dos cartões e do kanban: a lista
 *   vale pelo primeiro item; um link é o arquivo alvo; http:// ou https://
 *   é URL; file:/// é arquivo local (só no desktop); #rrggbb é uma cor; o
 *   resto é um caminho a procurar na vault. Vazio dá null.
 * - isImagePath(caminho) diz se a extensão é de imagem.
 *
 * DEPENDÊNCIAS
 * Pode importar: nenhum módulo de src/
 * Não pode importar: obsidian
 *
 * TESTES
 * tests/image.test.ts
 *
 * REFERÊNCIAS
 * D-051.
 *
 * NOTAS PARA IA
 * No Bases, o valor de uma propriedade que é link já chega resolvido; num
 * CSV, o link é texto, e [[…]] faz o papel do link (o Obsidian é soberano
 * nos links). Não acrescente regra que o Bases não tem.
 *
 * DIÁRIO DE DECISÕES
 * Nenhuma decisão local.
 */

export const IMAGE_EXTENSIONS: readonly string[] = ["bmp", "png", "jpg", "jpeg", "gif", "svg", "webp", "avif"];

export type ImageSource =
  | { kind: "vault"; path: string }
  | { kind: "url"; url: string }
  | { kind: "file"; url: string }
  | { kind: "color"; color: string };

const LINK = /^!?\[\[([^\]|#^]+)(?:[#^][^\]|]*)?(?:\|[^\]]*)?\]\]$/;

function link(text: string): string | null {
  const m = LINK.exec(text);
  return m ? m[1]!.trim() : null;
}

/** O image() do Bases na tabela. */
export function formulaImage(text: string): ImageSource | null {
  const value = text.trim();
  if (value === "") return null;
  const target = link(value);
  if (target !== null) return { kind: "vault", path: target };
  if (value.startsWith("./") || value.startsWith("../") || !value.includes(":")) return { kind: "vault", path: value };
  if (value.startsWith("file:///")) return { kind: "file", url: value };
  return { kind: "url", url: value };
}

/** A capa dos cartões e do kanban do Bases. */
export function coverImage(value: string | readonly string[]): ImageSource | null {
  const first = typeof value === "string" ? value : (value[0] ?? "");
  const text = first.trim();
  if (text === "") return null;
  const target = link(text);
  if (target !== null) return { kind: "vault", path: target };
  if (/^https?:\/\//.test(text)) return { kind: "url", url: text };
  if (text.startsWith("file:///")) return { kind: "file", url: text };
  if (/^#[a-f\d]{6}$/i.test(text)) return { kind: "color", color: text };
  return { kind: "vault", path: text };
}

export function isImagePath(path: string): boolean {
  const dot = path.lastIndexOf(".");
  return dot >= 0 && IMAGE_EXTENSIONS.includes(path.slice(dot + 1).toLowerCase());
}

import { test } from "node:test";
import assert from "node:assert/strict";
import { coverImage, formulaImage, isImagePath } from "../src/view/image.js";

test("o image() da tabela, como no Bases: link, caminho da vault, URL (D-051)", () => {
  assert.deepEqual(formulaImage("capas/disco-a.jpg"), { kind: "vault", path: "capas/disco-a.jpg" });
  assert.deepEqual(formulaImage("[[disco-b.png|capa]]"), { kind: "vault", path: "disco-b.png" });
  assert.deepEqual(formulaImage("![[disco-b.png]]"), { kind: "vault", path: "disco-b.png" });
  assert.deepEqual(formulaImage("./c.jpg"), { kind: "vault", path: "./c.jpg" });
  assert.deepEqual(formulaImage("https://exemplo.org/c.jpg"), { kind: "url", url: "https://exemplo.org/c.jpg" });
  assert.deepEqual(formulaImage("file:///home/x/c.jpg"), { kind: "file", url: "file:///home/x/c.jpg" });
  assert.equal(formulaImage("  "), null);
});

test("a capa dos cartões, como no Bases: lista pelo primeiro, cor, URL, caminho (D-051)", () => {
  assert.deepEqual(coverImage(["a.png", "b.png"]), { kind: "vault", path: "a.png" });
  assert.deepEqual(coverImage("#1A2b3c"), { kind: "color", color: "#1A2b3c" });
  assert.deepEqual(coverImage("http://exemplo.org/a.png"), { kind: "url", url: "http://exemplo.org/a.png" });
  assert.deepEqual(coverImage("ftp:x"), { kind: "vault", path: "ftp:x" }, "só http(s) é URL na capa");
  assert.deepEqual(coverImage("#123"), { kind: "vault", path: "#123" });
  assert.equal(coverImage([]), null);
});

test("só as extensões de imagem do Obsidian", () => {
  assert.ok(isImagePath("a/b.JPG") && isImagePath("x.avif"));
  assert.ok(!isImagePath("nota.md") && !isImagePath("sem-extensao"));
});

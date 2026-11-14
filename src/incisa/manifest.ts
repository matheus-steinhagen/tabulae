/**
 * src/incisa/manifest.ts
 *
 * O QUE É
 * A leitura e a conferência do manifesto do incisa (`incisa --manifest`).
 *
 * POR QUE EXISTE
 * O tabulae nunca supõe uma capacidade que o manifesto não anuncia
 * (CLAUDE.md, fonte da verdade 3). Um contrato de outra versão bloqueia a
 * edição; uma capacidade ausente desliga só a função que depende dela
 * (ARQ-02). A impressão do manifesto diz quando o diagnóstico precisa rodar
 * de novo (GRD-13).
 *
 * CONTRATO
 * - readManifest(executável) devolve { ok: true, manifest } ou { ok: false,
 *   reason }; nunca lança por causa do incisa.
 * - checkManifest(manifest, necessárias) devolve contractOk e a lista das
 *   capacidades ausentes, na ordem pedida (por padrão, CORE_CAPABILITIES).
 * - CORE_CAPABILITIES: sem elas, a grade não abre. FEATURE_CAPABILITIES: as
 *   outras, cada uma com as funções (ids de comando) que desliga quando
 *   falta; capabilityOf(função) dá a capacidade de uma função, ou null.
 *   ALL_CAPABILITIES junta as duas; um teste confere que toda capacidade
 *   chamada em src/ está nela.
 * - fingerprint(manifest) é uma cadeia estável: versão, contrato e as
 *   capacidades em ordem alfabética.
 *
 * DEPENDÊNCIAS
 * Pode importar: incisa/envelope
 * Não pode importar: obsidian, incisa/transport, incisa/pending
 *
 * TESTES
 * tests/manifest.test.ts, tests/incisa-real.test.ts
 *
 * REFERÊNCIAS
 * Especificação, seção 1.6. D-003, D-032, D-033, D-048.
 *
 * NOTAS PARA IA
 * O manifesto real traz "capabilities" como lista de objetos com "id" e
 * "effect" (sondagem da rodada 6). A versão do incisa e o contract_version
 * vêm no topo; confira com `incisa --manifest` antes de mudar a leitura.
 *
 * DIÁRIO DE DECISÕES
 * L-01 (2026-11-11): as capacidades necessárias ficam em constantes deste
 *   módulo. Por quê: uma lista só, citada pelo diagnóstico e pelos testes.
 *   Status: ativa.
 * L-02 (2026-11-12): uma capacidade fora do núcleo que falta desliga só as
 *   funções dela (o comando some da paleta; a tecla e o menu avisam). Por
 *   quê: ARQ-02; um incisa antigo sem op.history ainda abre e edita
 *   (P-16). Status: ativa.
 */

import { execFile } from "node:child_process";
import { CONTRACT_VERSION } from "./envelope.js";

/** Sem estas, a grade não abre nem edita (o incisa fica "indisponível"). */
export const CORE_CAPABILITIES = ["record.query", "record.edit", "request.status"] as const;

/** As outras capacidades que o tabulae usa, cada uma com as funções que desliga quando falta. */
export const FEATURE_CAPABILITIES: Readonly<Record<string, readonly string[]>> = {
  "record.add": ["add-row", "new-csv"],
  "record.delete": ["delete-row"],
  "record.rename": ["rename-row"],
  "op.undo": ["undo"],
  "op.redo": ["redo"],
  "op.history": ["history"],
  "collection.convert": ["convert-csv"],
  "collection.field": ["rename-column"],
  "conflict.list": ["conflicts"],
  "conflict.resolve": ["conflicts"],
  "collection.state": ["reread-tail"],
};

export const ALL_CAPABILITIES: readonly string[] = [...CORE_CAPABILITIES, ...Object.keys(FEATURE_CAPABILITIES)];

/** A capacidade de que uma função (o id do comando) depende, se não é do núcleo. */
export function capabilityOf(feature: string): string | null {
  for (const [capability, features] of Object.entries(FEATURE_CAPABILITIES)) if (features.includes(feature)) return capability;
  return null;
}

export interface Capability {
  id: string;
  effect: string;
}

export interface Manifest {
  version: string;
  contractVersion: number;
  capabilities: Capability[];
}

export type ManifestResult = { ok: true; manifest: Manifest } | { ok: false; reason: "spawn_failed" | "not_json" | "bad_shape" };

export interface ManifestCheck {
  contractOk: boolean;
  missing: string[];
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function parseManifest(text: string): ManifestResult {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, reason: "not_json" };
  }
  if (!isObject(raw) || !Array.isArray(raw.capabilities)) return { ok: false, reason: "bad_shape" };
  const version = typeof raw.version === "string" ? raw.version : "";
  const contractVersion = typeof raw.contract_version === "number" ? raw.contract_version : NaN;
  const capabilities: Capability[] = [];
  for (const item of raw.capabilities) {
    if (isObject(item) && typeof item.id === "string") {
      capabilities.push({ id: item.id, effect: typeof item.effect === "string" ? item.effect : "" });
    }
  }
  return { ok: true, manifest: { version, contractVersion, capabilities } };
}

export function readManifest(executable: string, env?: NodeJS.ProcessEnv): Promise<ManifestResult> {
  return new Promise((resolve) => {
    execFile(executable, ["--manifest"], { env: env ?? process.env, maxBuffer: 8 * 1024 * 1024 }, (error, stdout) => {
      if (error && !stdout) {
        resolve({ ok: false, reason: "spawn_failed" });
        return;
      }
      resolve(parseManifest(stdout));
    });
  });
}

export function checkManifest(manifest: Manifest, required: readonly string[] = CORE_CAPABILITIES): ManifestCheck {
  const present = new Set(manifest.capabilities.map((c) => c.id));
  return {
    contractOk: manifest.contractVersion === CONTRACT_VERSION,
    missing: required.filter((id) => !present.has(id)),
  };
}

export function fingerprint(manifest: Manifest): string {
  const caps = manifest.capabilities.map((c) => `${c.id}:${c.effect}`).sort();
  return [manifest.version, String(manifest.contractVersion), ...caps].join("|");
}

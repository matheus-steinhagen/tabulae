/**
 * src/incisa/manifest.ts
 *
 * O QUE É
 * A leitura e a conferência do manifesto do incisa (`incisa --manifest`).
 *
 * POR QUE EXISTE
 * O tabularium nunca supõe uma capacidade que o manifesto não anuncia
 * (CLAUDE.md, fonte da verdade 3). Um contrato de outra versão bloqueia a
 * edição; uma capacidade ausente desliga só a função que depende dela
 * (ARQ-02). A impressão do manifesto diz quando o diagnóstico precisa rodar
 * de novo (GRD-13).
 *
 * CONTRATO
 * - readManifest(executável) devolve { ok: true, manifest } ou { ok: false,
 *   reason }; nunca lança por causa do incisa.
 * - checkManifest(manifest, necessárias) devolve contractOk e a lista das
 *   capacidades ausentes, na ordem pedida.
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
 * Especificação, seção 1.6. D-003.
 *
 * NOTAS PARA IA
 * O manifesto real traz "capabilities" como lista de objetos com "id" e
 * "effect" (sondagem da rodada 6). A versão do incisa e o contract_version
 * vêm no topo; confira com `incisa --manifest` antes de mudar a leitura.
 *
 * DIÁRIO DE DECISÕES
 * L-01 (2026-11-11): as capacidades necessárias da fase 1 ficam numa
 *   constante deste módulo. Por quê: uma lista só, citada pelo diagnóstico e
 *   pelos testes. Status: ativa.
 */

import { execFile } from "node:child_process";
import { CONTRACT_VERSION } from "./envelope.js";

export const PHASE1_CAPABILITIES = ["record.query", "record.edit", "request.status", "collection.fields"] as const;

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

export function checkManifest(manifest: Manifest, required: readonly string[] = PHASE1_CAPABILITIES): ManifestCheck {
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

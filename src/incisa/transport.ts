/**
 * src/incisa/transport.ts
 *
 * O QUE É
 * O transporte do protocolo: chama o `incisa --protocol` num processo, escreve
 * o envelope na entrada padrão e lê a resposta da saída padrão, em fluxo.
 *
 * POR QUE EXISTE
 * O incisa é chamado um processo por pedido (L-1 do diário). Tudo o que pode
 * dar errado entre o tabularium e o incisa (o executável não sobe, a saída não
 * é resposta, o tempo vence, a pessoa cancela) precisa virar um resultado que
 * o chamador trata, nunca uma exceção perdida (ARQ-01, ARQ-11).
 *
 * CONTRATO
 * - callIncisa(capability, params, options) devolve uma de três formas:
 *   { kind: "response" }, { kind: "transport_error" } ou
 *   { kind: "unknown_outcome" } (D-004). Nunca lança por causa do incisa.
 * - O executável é chamado pelo caminho absoluto, sem shell. O request_id é
 *   novo, a menos que options.requestId traga um (nova tentativa, pendente).
 * - Tempo limite por efeito (D-005); vencido ou cancelado depois de o
 *   envelope ser escrito, é unknown_outcome, com o request_id.
 * - options.commandPrefix troca o executável por um prefixo (a medição dentro
 *   do Flatpak, D-007); o último argumento do prefixo recebe "--protocol".
 * - Cada resultado traz os tempos medidos (até o fim da saída e do parse).
 *
 * DEPENDÊNCIAS
 * Pode importar: incisa/envelope
 * Não pode importar: obsidian, incisa/manifest, incisa/pending
 *
 * TESTES
 * tests/transport.test.ts (incisa falso), tests/incisa-real.test.ts
 *
 * REFERÊNCIAS
 * Especificação, seção 1.5. D-003, D-004, D-005, D-007.
 *
 * NOTAS PARA IA
 * O envelope só conta como "escrito" depois do callback de escrita da entrada
 * padrão: antes disso, cancelar é transport_error "cancelled" (nada foi
 * pedido); depois, é unknown_outcome (o incisa pode ter gravado).
 *
 * DIÁRIO DE DECISÕES
 * L-01 (2026-11-11): o tempo do JSON.parse é medido à parte do tempo do
 *   processo. Por quê: o PF-07 separa o custo do incisa do custo do
 *   transporte (especificação 1.9). Status: ativa.
 */

import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { performance } from "node:perf_hooks";
import { buildEnvelope, parseResponse, type IncisaResponse, type Params } from "./envelope.js";

export type Effect = "read" | "write";

export const TIMEOUT_MS: Record<Effect, number> = { read: 60_000, write: 120_000 };

export interface CallOptions {
  executable: string;
  effect: Effect;
  requestId?: string;
  timeoutMs?: number;
  signal?: AbortSignal;
  commandPrefix?: readonly string[];
  env?: NodeJS.ProcessEnv;
}

export interface Timings {
  processMs: number;
  parseMs: number;
  totalMs: number;
}

export type TransportErrorCode = "spawn_failed" | "bad_output" | "cancelled";

export type CallResult =
  | { kind: "response"; requestId: string; response: IncisaResponse; timings: Timings }
  | {
      kind: "transport_error";
      requestId: string;
      code: TransportErrorCode;
      exitCode: number | null;
      stderrTail: string;
      timings: Timings;
    }
  | { kind: "unknown_outcome"; requestId: string; reason: "timeout" | "cancelled"; timings: Timings };

const STDERR_TAIL = 400;

export function callIncisa(capability: string, params: Params, options: CallOptions): Promise<CallResult> {
  const requestId = options.requestId ?? randomUUID();
  const envelope = JSON.stringify(buildEnvelope(capability, params, requestId));
  const timeoutMs = options.timeoutMs ?? TIMEOUT_MS[options.effect];
  const [command, ...args] = options.commandPrefix
    ? [...options.commandPrefix, "--protocol"]
    : [options.executable, "--protocol"];
  const start = performance.now();

  return new Promise<CallResult>((resolve) => {
    let written = false;
    let settled = false;
    let stdout = "";
    let stderr = "";
    let timer: NodeJS.Timeout | undefined;

    const elapsed = (): Timings => {
      const now = performance.now() - start;
      return { processMs: now, parseMs: 0, totalMs: now };
    };
    const finish = (result: CallResult): void => {
      if (settled) return;
      settled = true;
      if (timer) clearTimeout(timer);
      options.signal?.removeEventListener("abort", onAbort);
      resolve(result);
    };
    const stopWith = (reason: "timeout" | "cancelled"): void => {
      child.kill("SIGTERM");
      if (written) finish({ kind: "unknown_outcome", requestId, reason, timings: elapsed() });
      else finish({ kind: "transport_error", requestId, code: "cancelled", exitCode: null, stderrTail: "", timings: elapsed() });
    };
    const onAbort = (): void => stopWith("cancelled");

    const child = spawn(command as string, args, { shell: false, env: options.env ?? process.env, stdio: ["pipe", "pipe", "pipe"] });

    if (options.signal?.aborted) {
      stopWith("cancelled");
      return;
    }
    options.signal?.addEventListener("abort", onAbort, { once: true });
    timer = setTimeout(() => stopWith("timeout"), timeoutMs);

    child.on("error", () => {
      finish({ kind: "transport_error", requestId, code: "spawn_failed", exitCode: null, stderrTail: stderr.slice(-STDERR_TAIL), timings: elapsed() });
    });
    child.stdout.setEncoding("utf8");
    child.stderr.setEncoding("utf8");
    child.stdout.on("data", (chunk: string) => {
      stdout += chunk;
    });
    child.stderr.on("data", (chunk: string) => {
      stderr += chunk;
    });
    child.stdin.on("error", () => {
      // O processo fechou a entrada antes de ler tudo: o fechamento decide.
    });
    child.stdin.end(envelope, () => {
      written = true;
    });

    child.on("close", (exitCode) => {
      if (settled) return;
      const processMs = performance.now() - start;
      const parseStart = performance.now();
      const parsed = parseResponse(stdout);
      const parseMs = performance.now() - parseStart;
      const timings = { processMs, parseMs, totalMs: performance.now() - start };
      if (parsed.ok) finish({ kind: "response", requestId, response: parsed.response, timings });
      else finish({ kind: "transport_error", requestId, code: "bad_output", exitCode, stderrTail: stderr.slice(-STDERR_TAIL), timings });
    });
  });
}

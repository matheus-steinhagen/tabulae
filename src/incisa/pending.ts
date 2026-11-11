/**
 * src/incisa/pending.ts
 *
 * O QUE É
 * A operação de resultado desconhecido: o estado de uma gravação e a sua
 * resolução pelo `request.status`, com o mesmo request_id.
 *
 * POR QUE EXISTE
 * Quando a resposta de uma gravação não chega (tempo vencido, processo
 * morto, cancelamento depois do envelope), o tabularium não sabe se gravou.
 * Nunca a apresenta como sucesso nem como falha, e nunca reenvia com um id
 * novo (ARQ-11). O incisa guarda em disco os pedidos que gravaram (S-21); um
 * pedido recusado não fica guardado (S-22).
 *
 * CONTRATO
 * - resolvePending(requestId, options) devolve:
 *   { state: "committed", operationId } quando o incisa diz committed;
 *   { state: "not_written" } quando diz not_found (não gravou ou nunca
 *   chegou: o chamador relê a linha e a pessoa decide, nunca reenvio
 *   automático);
 *   { state: "unknown" } quando o incisa diz unknown ou o transporte falha.
 * - OperationState lista os estados de uma gravação (ARQ-11).
 *
 * DEPENDÊNCIAS
 * Pode importar: incisa/transport, incisa/envelope
 * Não pode importar: obsidian, incisa/manifest
 *
 * TESTES
 * tests/pending.test.ts (incisa falso), tests/incisa-real.test.ts
 *
 * REFERÊNCIAS
 * Especificação, seção 1.7. D-003, D-004.
 *
 * NOTAS PARA IA
 * Guardar os ids pendentes no armazenamento local e conferi-los ao carregar
 * o plugin é da fase do plugin; este módulo só resolve um id.
 *
 * DIÁRIO DE DECISÕES
 * L-01 (2026-11-11): o not_found vira "not_written", não "refused". Por
 *   quê: a S-22 mostrou que o incisa não distingue um recusado de um que
 *   nunca chegou; o nome não pode prometer o que não sabe. Status: ativa.
 */

import { callIncisa, type CallOptions } from "./transport.js";

export type OperationState = "prepared" | "sent" | "committed" | "refused" | "unknown";

export type Resolution =
  | { state: "committed"; operationId: string | null }
  | { state: "not_written" }
  | { state: "unknown" };

export async function resolvePending(requestId: string, options: Omit<CallOptions, "effect" | "requestId">): Promise<Resolution> {
  const result = await callIncisa("request.status", { request_id: requestId }, { ...options, effect: "read" });
  if (result.kind !== "response" || result.response.status !== "ok" || !result.response.data) return { state: "unknown" };
  const status = result.response.data.request_status;
  if (status === "committed") {
    const op = result.response.data.operation_id;
    return { state: "committed", operationId: typeof op === "string" ? op : null };
  }
  if (status === "not_found") return { state: "not_written" };
  return { state: "unknown" };
}

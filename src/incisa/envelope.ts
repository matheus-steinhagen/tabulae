/**
 * src/incisa/envelope.ts
 *
 * O QUE É
 * O envelope do protocolo do incisa: monta o pedido e lê a resposta, sem
 * nenhum efeito colateral (nem processo, nem arquivo, nem relógio).
 *
 * POR QUE EXISTE
 * Toda leitura e toda gravação do tabulae passam pelo incisa (R-02). O
 * formato do pedido e da resposta é do contrato do ecossistema; separá-lo do
 * transporte deixa a regra testável sem processo nenhum (camada 1 da ARQ-08).
 *
 * CONTRATO
 * - buildEnvelope(capability, params, requestId) devolve o pedido com
 *   contract_version 2 e caller "tabulae" (o incisa fala uma versão só; a
 *   2 desde o 1.122.0, D-376 dele; D-046).
 * - parseResponse(texto) devolve { ok: true, response } ou { ok: false,
 *   reason }; um texto que não é JSON, ou sem status conhecido, nunca vira
 *   uma resposta inventada. O operation_id de uma gravação confirmada vem
 *   no topo da resposta (sondagem da fase 2) e vira operationId.
 * - Só códigos atravessam este módulo; nenhuma frase para a tela.
 *
 * DEPENDÊNCIAS
 * Pode importar: nenhum módulo de src/
 * Não pode importar: obsidian, incisa/transport
 *
 * TESTES
 * tests/envelope.test.ts
 *
 * REFERÊNCIAS
 * Especificação, seção 1.4. D-003, D-004, D-046.
 *
 * NOTAS PARA IA
 * O incisa responde status "ok" (leitura), "committed", "refused" ou
 * "unknown"; "replayed" vem no reenvio de um request_id já gravado (S-20).
 * Não acrescente campos que o incisa não manda: o manifesto é a fonte.
 *
 * DIÁRIO DE DECISÕES
 * L-01 (2026-11-11): parseResponse não lança exceção; devolve o motivo.
 *   Por quê: o transporte transforma o motivo em transport_error (D-004).
 *   Status: ativa.
 * L-02 (2026-11-14): o contract_version passa a 2. Por quê: o incisa
 *   1.122.0 subiu para 2 (D-376 dele) e recusa o pedido em outra versão
 *   (unsupported); sem a troca, toda leitura e gravação falhava. Status:
 *   ativa.
 */

export const CONTRACT_VERSION = 2;
export const CALLER_ID = "tabulae";

export type Params = Record<string, unknown>;

export interface Envelope {
  contract_version: number;
  request_id: string;
  caller: { id: string };
  capability: string;
  params: Params;
}

export type ResponseStatus = "ok" | "committed" | "refused" | "unknown";

export interface IncisaError {
  code: string;
  message: string;
  details: Record<string, unknown>;
}

export interface IncisaResponse {
  requestId: string | null;
  status: ResponseStatus;
  data: Record<string, unknown> | null;
  error: IncisaError | null;
  replayed: boolean;
  operationId: string | null;
}

export type ParseResult =
  | { ok: true; response: IncisaResponse }
  | { ok: false; reason: "not_json" | "not_object" | "bad_status" };

const STATUSES: readonly ResponseStatus[] = ["ok", "committed", "refused", "unknown"];

export function buildEnvelope(capability: string, params: Params, requestId: string): Envelope {
  return {
    contract_version: CONTRACT_VERSION,
    request_id: requestId,
    caller: { id: CALLER_ID },
    capability,
    params,
  };
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readError(value: unknown): IncisaError | null {
  if (!isObject(value)) return null;
  return {
    code: typeof value.code === "string" ? value.code : "",
    message: typeof value.message === "string" ? value.message : "",
    details: isObject(value.details) ? value.details : {},
  };
}

export function parseResponse(text: string): ParseResult {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, reason: "not_json" };
  }
  if (!isObject(raw)) return { ok: false, reason: "not_object" };
  const status = raw.status;
  if (typeof status !== "string" || !STATUSES.includes(status as ResponseStatus)) {
    return { ok: false, reason: "bad_status" };
  }
  return {
    ok: true,
    response: {
      requestId: typeof raw.request_id === "string" ? raw.request_id : null,
      status: status as ResponseStatus,
      data: isObject(raw.data) ? raw.data : null,
      error: readError(raw.error),
      replayed: raw.replayed === true || (isObject(raw.data) && raw.data.replayed === true),
      operationId: typeof raw.operation_id === "string" ? raw.operation_id : null,
    },
  };
}

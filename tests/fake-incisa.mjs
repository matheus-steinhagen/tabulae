#!/usr/bin/env node
// O incisa falso dos testes (D-006, ARQ-13): só repete o que o roteiro manda.
// O roteiro vem da variável FAKE_INCISA_SCRIPT (JSON): { delayMs, cutAfter,
// rawStdout, hang, exitCode, response, byCapability }. "response" é a resposta
// guardada; "byCapability" escolhe a resposta pela capacidade do pedido (a
// sessão pedia collection.fields e record.query juntos; hoje só o record.query). O request_id do
// pedido é copiado para a resposta quando ela não traz um.
import { readFileSync } from "node:fs";

const script = JSON.parse(process.env.FAKE_INCISA_SCRIPT ?? "{}");
const input = readFileSync(0, "utf8");
if (script.recordTo) {
  const { appendFileSync } = await import("node:fs");
  appendFileSync(script.recordTo, input + "\n");
}
if (script.hang) setInterval(() => {}, 1000);
else {
  const envelope = JSON.parse(input);
  let out = script.rawStdout ?? JSON.stringify({ request_id: envelope.request_id, ...(script.byCapability?.[envelope.capability] ?? script.response) });
  if (typeof script.cutAfter === "number") out = out.slice(0, script.cutAfter);
  setTimeout(() => {
    process.stdout.write(out, () => process.exit(script.exitCode ?? 0));
  }, script.delayMs ?? 0);
}

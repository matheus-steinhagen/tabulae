// Utilidades dos testes: o caminho do incisa falso e o do incisa real.
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { existsSync } from "node:fs";

export const FAKE = join(dirname(fileURLToPath(import.meta.url)), "fake-incisa.mjs");
export const REAL_INCISA = process.env.TABULARIUM_INCISA ?? "/home/steinfer/dev/incisa/.venv/bin/incisa";
export const realIncisaAvailable = (): boolean => existsSync(REAL_INCISA);

export function fakeEnv(script: Record<string, unknown>): NodeJS.ProcessEnv {
  return { ...process.env, FAKE_INCISA_SCRIPT: JSON.stringify(script) };
}

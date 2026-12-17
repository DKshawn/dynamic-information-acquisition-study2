import { createHmac } from "node:crypto";
import { EXPERIMENT_CONFIG } from "@/config/experiment";
import type { CardOption, PlannedTrial } from "@/types/experiment";

// Address each draw independently. Retrying a refill cannot resample a signal or
// change a later round. Only the server has the seed and the winning card.
export function signalAt(seed: string, trial: PlannedTrial, step: number): CardOption {
  const draw = createHmac("sha256", seed)
    .update(`signal-v1:${trial.isPractice ? "practice" : "main"}:${trial.trialIndex}:${step}`)
    .digest().readUInt32BE(0) / 4294967296;
  return draw < trial.signalDiagnosticity ? trial.trueState : trial.trueState === "A" ? "B" : "A";
}

export function signalBatch(seed: string, trial: PlannedTrial, offset: number): CardOption[] {
  return Array.from({ length: EXPERIMENT_CONFIG.signalBatchSize },
    (_, index) => signalAt(seed, trial, offset + index + 1));
}

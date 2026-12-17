"use client";

import { useEffect, useState } from "react";
import { EXPERIMENT_CONFIG } from "@/config/experiment";
import type { CardOption, ClientTrial } from "@/types/experiment";

// TrialRunner is keyed by round. Refills are speculative, never counted as observations.
export function useSignalBuffer(trial: ClientTrial, participantId: string | undefined,
  observed: number, ended: boolean, initial: CardOption[] = trial.signals) {
  const [buffer, setBuffer] = useState(initial);
  const offset = Math.floor(buffer.length / EXPERIMENT_CONFIG.signalBatchSize) * EXPERIMENT_CONFIG.signalBatchSize;
  const needsMore = !ended && offset - observed <= EXPERIMENT_CONFIG.signalBatchSize / 2;

  useEffect(() => {
    if (!participantId || !needsMore) return;
    let closed = false;
    let retry: number;
    let controller: AbortController;

    async function refill() {
      controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 8000);
      try {
        const response = await fetch("/api/trial/signals", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ participantId, isPractice: trial.isPractice, trialIndex: trial.trialIndex, offset }),
          signal: controller.signal,
        });
        if (!response.ok) throw new Error("Unable to refill signals");
        const data = await response.json();
        if (data.offset !== offset || !Array.isArray(data.signals) || !data.signals.length ||
            data.signals.some((s: CardOption) => s !== "A" && s !== "B")) {
          throw new Error("Invalid signal buffer");
        }
        if (!closed) setBuffer(prev => prev.slice(0, offset).concat(data.signals));
      } catch {
        if (!closed) retry = window.setTimeout(refill, 1500);
      } finally {
        window.clearTimeout(timeout);
      }
    }
    void refill();
    return () => {
      closed = true;
      controller.abort();
      window.clearTimeout(retry);
    };
  }, [trial, participantId, needsMore, offset]);
  return buffer;
}

import type { PlannedTrial } from "@/types/experiment";

type Terms = Pick<PlannedTrial, "stakeAmount" | "discountFactor" | "costPerSignal">;

// Evaluate from the original prize. Rounding the previous display would compound errors.
export function discountedPrize(stake: number, factor: number, count: number): number {
  return Math.round(stake * 100 * factor ** count) / 100;
}

export function choicePayoff(trial: Terms, count: number, correct: boolean): number {
  if (trial.discountFactor != null) {
    return correct ? discountedPrize(trial.stakeAmount, trial.discountFactor, count) : 0;
  }
  // Already issued fixed-fee sessions keep their original terms.
  if (trial.costPerSignal == null) throw new Error("Missing trial payoff rule");
  return Number((2.4 + (correct ? trial.stakeAmount : 0) - count * trial.costPerSignal).toFixed(2));
}

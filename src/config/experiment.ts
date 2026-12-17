export const EXPERIMENT_CONFIG = {
  studyTitle: "Card Choice Study",
  currencySymbol: "$",
  currencyCode: "USD",
  jpyPerUsd: 150,

  // Fixed participation fee
  basePay: 3.0,

  // Participant-level prize menu, independent of the forecast incentive.
  stakeMenus: {
    lower: { low: 3, high: 6 },
    higher: { low: 6, high: 12 },
  },
  discountFactor: 0.978, // Applied once per displayed signal, never per second.

  // Belief-elicitation bonus (cross-randomized between participants)
  // Incentivized arm: BSR draw on a separate randomly chosen trial with a pre-drawn signal number
  // No-incentive arm: flat completion bonus (independent of slider reports)
  bsrStepPercent: 30,
  beliefBonusAmount: 2.0,
  noIncentiveFlatBonus: 1.0,

  // Signal environment (Two-State, Two-Action with high diagnosticity)
  signalDiagnosticity: 0.7, // P(signal = trueState | trueState)
  priorStrengths: [0.5, 0.7, 0.8] as const,
  signalBatchSize: 4, // Transport buffer, refilled until the participant chooses.

  // Supply regimes (within-subject)
  supplyModes: {
    fast: {
      label: "Fast Auto (1.0 s)",
      refreshIntervalMs: 1000,
    },
    slow: {
      label: "Slow Auto (4.0 s)",
      refreshIntervalMs: 4000,
    },
    self_paced: {
      label: "Self-Paced",
      refreshIntervalMs: null,
    },
  } as const,

  // Condition-matched repetitions (2 copies of the 18 conditions = 36 main trials)
  conditionMatchedReps: 2,
  practiceTrialsCount: 3,
  estimatedMinutes: 18,

  // Platform integration hooks (configured via env vars when ready for Prolific)
  platformMode: process.env.NEXT_PUBLIC_PLATFORM_MODE || "auto",
} as const;

export type PriorStrength = typeof EXPERIMENT_CONFIG.priorStrengths[number];
export const MAIN_ROUNDS = EXPERIMENT_CONFIG.priorStrengths.length *
  Object.keys(EXPERIMENT_CONFIG.supplyModes).length *
  Object.keys(EXPERIMENT_CONFIG.stakeMenus.lower).length * EXPERIMENT_CONFIG.conditionMatchedReps;

// Keep ten-card probabilities exact when converting between the two sides.
export const DECKS = EXPERIMENT_CONFIG.priorStrengths.flatMap(strength => {
  const count = Math.round(strength * 10);
  return (count === 5 ? [5] : [count, 10 - count]).map(countA => ({
    countA, priorB: (10 - countA) / 10, priorStrength: strength,
    favoredCard: countA === 5 ? "none" as const : countA > 5 ? "A" as const : "B" as const,
  }));
}).sort((a, b) => b.countA - a.countA);

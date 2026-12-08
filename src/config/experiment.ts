export const EXPERIMENT_CONFIG = {
  studyTitle: "Card Choice Study",
  currencySymbol: "$",
  currencyCode: "USD",
  jpyPerUsd: 150,

  // Fixed participation fee
  basePay: 2.0,

  // Trial-level choice parameters (selected 1 main trial at random)
  // Choice payoff = trialBudget + (correct ? stake : 0) - nSignals * costPerSignal
  // Having trialBudget >= maxSignals * highCostPerSignal ensures choice payoff is always >= 0
  // while keeping marginal signal cost strictly linear in both win and loss outcomes.
  choiceTrialBudget: 2.4,
  stakes: {
    low: {
      label: "Low Stake",
      amount: 2.0,
      costPerSignal: 0.04, // 2.0% of stake per signal
    },
    high: {
      label: "High Stake",
      amount: 6.0,
      costPerSignal: 0.12, // 2.0% of stake per signal
    },
  },

  // Belief-elicitation bonus (cross-randomized between participants)
  // Incentivized arm: BSR draw on a separate randomly chosen trial & random instant t*
  // No-incentive arm: flat completion bonus (independent of slider reports)
  beliefBonusAmount: 2.0,
  noIncentiveFlatBonus: 1.0,

  // Signal environment (Two-State, Two-Action with high diagnosticity)
  signalDiagnosticity: 0.7, // P(signal = trueState | trueState)
  priorStrengths: [0.5, 0.8] as const,
  maxSignalsPerTrial: 20,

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

  // Condition-matched repetitions (2 copies of the 12 conditions = 24 main trials)
  conditionMatchedReps: 2,
  practiceTrialsCount: 3,

  // Platform integration hooks (configured via env vars when ready for Prolific)
  platformMode: process.env.NEXT_PUBLIC_PLATFORM_MODE || "auto",
  prolificCompletionUrl: process.env.NEXT_PUBLIC_PROLIFIC_COMPLETION_URL || "",
} as const;

import { EXPERIMENT_CONFIG } from "@/config/experiment";
import {
  CardOption,
  CommittedRevision,
  ObservedSignalEvent,
  PlannedTrial,
  StakeLevel,
  SupplyMode,
} from "@/types/experiment";

/**
 * Deterministic 32-bit PRNG (Mulberry32) seeded from a string hash
 * so each participant gets an independent yet reproducible trial sequence.
 */
export function hashSeed(seedStr: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seedStr.length; i++) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function createRng(seedStr: string): () => number {
  let state = hashSeed(seedStr);
  return function () {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffleInPlace<T>(arr: T[], rng: () => number): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

/**
 * Compute exact Bayesian posterior P(omega = B | priorB, observed signals).
 */
export function computeBayesianPosteriorB(
  priorB: number,
  signals: ObservedSignalEvent[],
  diagnosticity: number
): number {
  let countB = 0;
  let countA = 0;
  for (const s of signals) {
    if (s.signal === "B") countB++;
    else countA++;
  }
  const diff = countB - countA;
  const lr = Math.pow(diagnosticity / (1 - diagnosticity), diff);
  const priorOdds = priorB / (1 - priorB);
  const postOdds = priorOdds * lr;
  return postOdds / (1 + postOdds);
}

/**
 * Evaluate the Binarized Scoring Rule (BSR) score at a given report b in [0, 1]
 * against the true latent state omega in {'A', 'B'}.
 * S = 1 - (b - 1{omega = B})^2
 */
export function computeBsrScore(reportB: number, trueState: CardOption): number {
  const indicatorB = trueState === "B" ? 1 : 0;
  const err = reportB - indicatorB;
  return Math.max(0, Math.min(1, 1 - err * err));
}

// Draws start at 0.0000 and end at 0.9999. Ties lose, including a zero score.
export function isBsrWin(draw: number, score: number): boolean {
  return draw < score;
}

/**
 * Find the active slider report at evaluation instant t* in [0, stoppingTimeMs].
 */
export function getReportAtTime(
  priorB: number,
  committedRevisions: CommittedRevision[],
  evalTimeMs: number
): number {
  let current = priorB;
  for (const rev of committedRevisions) {
    if (rev.tMs <= evalTimeMs) {
      current = rev.value;
    } else {
      break;
    }
  }
  return current;
}

/**
 * Build the 2 practice trials + 24 randomized condition-matched main trials
 * for a single participant.
 */
export function generateParticipantSchedule(seedStr: string): PlannedTrial[] {
  const rng = createRng(seedStr);
  const q = EXPERIMENT_CONFIG.signalDiagnosticity;
  const maxSignals = EXPERIMENT_CONFIG.maxSignalsPerTrial;

  const generateSignals = (trueState: CardOption): CardOption[] => {
    const out: CardOption[] = [];
    for (let k = 0; k < maxSignals; k++) {
      const match = rng() < q;
      if (match) {
        out.push(trueState);
      } else {
        out.push(trueState === "B" ? "A" : "B");
      }
    }
    return out;
  };

  // Practice trials (cover all 3 supply regimes: fast, slow, self_paced)
  const practiceDefs: Array<{
    priorStrength: 0.5 | 0.8;
    supplyMode: SupplyMode;
    stakeLevel: StakeLevel;
  }> = [
    { priorStrength: 0.5, supplyMode: "fast", stakeLevel: "low" },
    { priorStrength: 0.8, supplyMode: "slow", stakeLevel: "high" },
    { priorStrength: 0.8, supplyMode: "self_paced", stakeLevel: "low" },
  ];

  const practiceTrials: PlannedTrial[] = practiceDefs.map((def, idx) => {
    const favoredCard: "A" | "B" | "none" =
      def.priorStrength === 0.5 ? "none" : rng() < 0.5 ? "A" : "B";
    const priorB =
      favoredCard === "none"
        ? 0.5
        : favoredCard === "B"
        ? def.priorStrength
        : Number((1 - def.priorStrength).toFixed(2));
    const trueState: CardOption = rng() < priorB ? "B" : "A";
    const stakeCfg = EXPERIMENT_CONFIG.stakes[def.stakeLevel];
    const supplyCfg = EXPERIMENT_CONFIG.supplyModes[def.supplyMode];
    return {
      trialIndex: idx + 1,
      isPractice: true,
      conditionId: `P${idx + 1}`,
      repSet: 1,
      priorStrength: def.priorStrength,
      favoredCard,
      priorB,
      signalDiagnosticity: q,
      supplyMode: def.supplyMode,
      refreshIntervalMs: supplyCfg.refreshIntervalMs,
      stakeLevel: def.stakeLevel,
      stakeAmount: stakeCfg.amount,
      costPerSignal: stakeCfg.costPerSignal,
      trueState,
      signals: generateSignals(trueState),
    };
  });

  // Main trials: 2 priors x 3 supply modes x 2 stakes = 12 base conditions,
  // repeated twice (repSet 1 & 2) with condition-matched pairing and fully randomized order.
  const supplyList: SupplyMode[] = ["fast", "slow", "self_paced"];
  const stakeList: StakeLevel[] = ["low", "high"];
  const priorList: Array<0.5 | 0.8> = [0.5, 0.8];

  const mainTrialsRaw: PlannedTrial[] = [];
  for (const repSet of [1, 2] as const) {
    let condNum = 0;
    for (const priorStrength of priorList) {
      for (const supplyMode of supplyList) {
        for (const stakeLevel of stakeList) {
          condNum++;
          const favoredCard: "A" | "B" | "none" =
            priorStrength === 0.5 ? "none" : rng() < 0.5 ? "A" : "B";
          const priorB =
            favoredCard === "none"
              ? 0.5
              : favoredCard === "B"
              ? priorStrength
              : Number((1 - priorStrength).toFixed(2));
          const trueState: CardOption = rng() < priorB ? "B" : "A";
          const stakeCfg = EXPERIMENT_CONFIG.stakes[stakeLevel];
          const supplyCfg = EXPERIMENT_CONFIG.supplyModes[supplyMode];

          mainTrialsRaw.push({
            trialIndex: 0, // assigned after shuffle
            isPractice: false,
            conditionId: `C${String(condNum).padStart(2, "0")}`,
            repSet,
            priorStrength,
            favoredCard,
            priorB,
            signalDiagnosticity: q,
            supplyMode,
            refreshIntervalMs: supplyCfg.refreshIntervalMs,
            stakeLevel,
            stakeAmount: stakeCfg.amount,
            costPerSignal: stakeCfg.costPerSignal,
            trueState,
            signals: generateSignals(trueState),
          });
        }
      }
    }
  }

  shuffleInPlace(mainTrialsRaw, rng);
  const mainTrials = mainTrialsRaw.map((t, i) => ({
    ...t,
    trialIndex: i + 1,
  }));

  return [...practiceTrials, ...mainTrials];
}

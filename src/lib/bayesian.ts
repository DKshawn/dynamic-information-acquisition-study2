import { EXPERIMENT_CONFIG } from "@/config/experiment";
import {
  CardOption,
  CommittedRevision, BsrTarget, SavedTrialRecord,
  ObservedSignalEvent,
  PlannedTrial,
  StakeArm,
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
  const diff = signals.reduce((n, s) => n + (s.signal === "B" ? 1 : -1), 0);
  return posteriorFromBalance(priorB, diff, diagnosticity);
}

export function posteriorFromBalance(priorB: number, diff: number, q: number): number {
  // Use log odds so long, one-sided sequences never produce Infinity / Infinity.
  const logOdds = Math.log(priorB / (1 - priorB)) + diff * Math.log(q / (1 - q));
  if (logOdds >= 0) return 1 / (1 + Math.exp(-logOdds));
  const odds = Math.exp(logOdds);
  return odds / (1 + odds);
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

// Independent Bernoulli draws, starting at step one. No cap or clock dependence.
export function drawBsrTarget(randomInt: (limit: number) => number): BsrTarget {
  const percent = EXPERIMENT_CONFIG.bsrStepPercent;
  let step = 1;
  while (randomInt(100) >= percent) step++;
  return { bsrStepProbability: percent / 100, bsrTargetStep: step };
}

export function evaluateBsrStep(
  trial: Pick<SavedTrialRecord, "signalsObservedCount" | "committedRevisions" | "priorB">,
  target: BsrTarget
) {
  const n = trial.signalsObservedCount;
  const step = Math.min(n, target.bsrTargetStep);
  // Click order resolves ties even when both sides of an arrival share a timestamp.
  let revision: CommittedRevision | undefined;
  for (const r of trial.committedRevisions) {
    if (r.signalStep > step) break;
    revision = r;
  }
  return {
    ...target, bsrMethod: "geometric_signal" as const,
    bsrObservedCount: n, bsrEvalStep: step, bsrUsedFallback: n < target.bsrTargetStep,
    bsrReportStep: revision?.signalStep ?? null, bsrReportTimeMs: revision?.tMs ?? null,
    beliefReportAtEval: revision?.value ?? trial.priorB,
  };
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
 * Build the 3 practice trials + 36 randomized condition-matched main trials
 * without the server's initial signal buffers. Local previews simulate signals on demand.
 */
export function generateTrialPlan(seedStr: string, stakeArm: StakeArm): PlannedTrial[] {
  const rng = createRng(seedStr);
  const q = EXPERIMENT_CONFIG.signalDiagnosticity;
  const stakes = EXPERIMENT_CONFIG.stakeMenus[stakeArm];

  // Practice trials (cover all 3 supply regimes: fast, slow, self_paced)
  const practiceDefs: Array<{
    priorStrength: PlannedTrial["priorStrength"];
    supplyMode: SupplyMode;
    stakeLevel: StakeLevel;
  }> = [
    { priorStrength: 0.5, supplyMode: "fast", stakeLevel: "low" },
    { priorStrength: 0.7, supplyMode: "slow", stakeLevel: "high" },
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
      stakeArm,
      stakeAmount: stakes[def.stakeLevel],
      discountFactor: EXPERIMENT_CONFIG.discountFactor,
      costPerSignal: null,
      trueState,
      signals: [],
    };
  });

  // Main trials: 3 priors x 3 supply modes x 2 stakes = 18 base conditions,
  // repeated twice (repSet 1 & 2) with condition-matched pairing and fully randomized order.
  const supplyList: SupplyMode[] = ["fast", "slow", "self_paced"];
  const stakeList: StakeLevel[] = ["low", "high"];
  const priorList = EXPERIMENT_CONFIG.priorStrengths;

  // Within each mode × stake pair, randomly choose the first direction
  // and reverse it in the matched repetition before shuffling all trials.
  const firstDirection = new Map<number, CardOption>();
  const mainTrialsRaw: PlannedTrial[] = [];
  for (const repSet of [1, 2] as const) {
    for (const priorStrength of priorList) {
      // Keep C01–06 (50%) and C07–12 (80%) stable in historical exports.
      const offsets = { 0.5: 0, 0.8: 6, 0.7: 12 };
      let condNum = offsets[priorStrength];
      for (const supplyMode of supplyList) {
        for (const stakeLevel of stakeList) {
          condNum++;
          let favoredCard: CardOption | "none" = "none";
          if (priorStrength !== 0.5) {
            if (repSet === 1) {
              favoredCard = rng() < 0.5 ? "A" : "B";
              firstDirection.set(condNum, favoredCard);
            } else {
              favoredCard = firstDirection.get(condNum) === "A" ? "B" : "A";
            }
          }
          const priorB =
            favoredCard === "none"
              ? 0.5
              : favoredCard === "B"
              ? priorStrength
              : Number((1 - priorStrength).toFixed(2));
          const trueState: CardOption = rng() < priorB ? "B" : "A";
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
            stakeArm,
            stakeAmount: stakes[stakeLevel],
            discountFactor: EXPERIMENT_CONFIG.discountFactor,
            costPerSignal: null,
            trueState,
            signals: [],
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

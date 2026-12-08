export type CardOption = "A" | "B";
export type SupplyMode = "fast" | "slow" | "self_paced";
export type StakeLevel = "low" | "high";
export type BeliefIncentiveArm = "incentivized" | "no_incentive";
export type PlatformSource = "prolific" | "lab" | "direct";
export type ExperimentLanguage = "en" | "ja";

export interface PlannedTrial {
  trialIndex: number; // 1-based within practice or main block
  isPractice: boolean;
  conditionId: string;
  repSet: 1 | 2;
  priorStrength: 0.5 | 0.8;
  favoredCard: "A" | "B" | "none";
  priorB: number; // 0.20, 0.50, or 0.80
  signalDiagnosticity: number; // 0.70
  supplyMode: SupplyMode;
  refreshIntervalMs: number | null;
  stakeLevel: StakeLevel;
  stakeAmount: number;
  costPerSignal: number;
  // Server-only ground truth (stripped before sending to browser)
  trueState: CardOption;
  signals: CardOption[]; // Pre-generated 20 signals
}

export type ClientTrial = Omit<PlannedTrial, "trueState">;

export interface ObservedSignalEvent {
  step: number; // 1-based signal count
  signal: CardOption;
  arrivedAtMs: number;
}

export interface SliderLogEvent {
  tMs: number;
  eventType: "drag_start" | "move" | "commit";
  value: number; // 0..1 probability that Card B is better
  signalStep: number; // number of signals observed at that moment
}

export interface CommittedRevision {
  tMs: number;
  value: number; // 0..1
  signalStep: number;
}

export interface TrialSubmissionPayload {
  participantId: string;
  trialIndex: number;
  isPractice: boolean;
  signalsObserved: ObservedSignalEvent[];
  sliderEvents: SliderLogEvent[];
  committedRevisions: CommittedRevision[];
  finalReport: number;
  stoppingTimeMs: number;
  chosenCard: CardOption;
  mismatchGuardCount: number;
  mismatchConfirmed: boolean;
}

export interface SavedTrialRecord {
  id?: string;
  participantId: string;
  trialIndex: number;
  isPractice: boolean;
  conditionId: string;
  repSet: 1 | 2;
  priorStrength: number;
  favoredCard: "A" | "B" | "none";
  priorB: number;
  signalDiagnosticity: number;
  supplyMode: SupplyMode;
  refreshIntervalMs: number | null;
  stakeLevel: StakeLevel;
  stakeAmount: number;
  costPerSignal: number;
  trueState: CardOption;
  signalsGenerated: CardOption[];
  signalsObservedCount: number;
  signalsObserved: ObservedSignalEvent[];
  sliderEvents: SliderLogEvent[];
  committedRevisions: CommittedRevision[];
  finalReport: number;
  stoppingTimeMs: number;
  chosenCard: CardOption;
  mismatchGuardCount: number;
  mismatchConfirmed: boolean;
  isCorrect: boolean;
  choiceNetPayoff: number;
  bayesianFinalB: number;
  createdAt: string;
}

export interface PayoutSummary {
  basePay: number;
  choiceTrialIndex: number;
  choiceTrialChosenCard: CardOption;
  choiceTrialTrueState: CardOption;
  choiceTrialCorrect: boolean;
  choiceTrialSignalsCount: number;
  choiceTrialStake: number;
  choiceTrialSignalCostTotal: number;
  choiceBonus: number;
  beliefIncentiveArm: BeliefIncentiveArm;
  beliefTrialIndex: number | null;
  beliefEvalTimeMs: number | null;
  beliefReportAtEval: number | null;
  beliefTrialTrueState: CardOption | null;
  bsrScore: number | null;
  bsrRandomDraw: number | null;
  beliefBonus: number;
  totalPay: number;
}

export interface ParticipantRecord {
  id: string;
  externalId: string;
  platform: PlatformSource;
  language: ExperimentLanguage;
  studyId: string | null;
  sessionId: string | null;
  beliefIncentiveArm: BeliefIncentiveArm;
  prngSeed: string;
  trialSchedule: PlannedTrial[];
  quizAttempts: number;
  consentAcceptedAt: string | null;
  completedAt: string | null;
  payoutSummary: PayoutSummary | null;
  createdAt: string;
}

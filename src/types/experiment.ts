import type { PriorStrength } from "@/config/experiment";

export type CardOption = "A" | "B";
export type SupplyMode = "fast" | "slow" | "self_paced";
export type StakeLevel = "low" | "high";
export type StakeArm = "lower" | "higher";
export type BeliefIncentiveArm = "incentivized" | "no_incentive";
export type PlatformSource = "prolific" | "lab" | "direct";
export type ExperimentLanguage = "en" | "ja" | "zh";

export interface PlannedTrial {
  trialIndex: number; // 1-based within practice or main block
  isPractice: boolean;
  conditionId: string;
  repSet: 1 | 2;
  priorStrength: PriorStrength;
  favoredCard: "A" | "B" | "none";
  priorB: number; // 0.20, 0.30, 0.50, 0.70, or 0.80
  signalDiagnosticity: number; // 0.70
  supplyMode: SupplyMode;
  refreshIntervalMs: number | null;
  stakeLevel: StakeLevel;
  stakeAmount: number;
  stakeArm?: StakeArm | null;
  discountFactor?: number | null; // Absent for legacy linear-fee rounds.
  costPerSignal: number | null;
  // Server-only ground truth (stripped before sending to browser)
  trueState: CardOption;
  signals: CardOption[]; // First buffer for streamed rounds, full sequence on legacy schedules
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

export const TRIAL_EVENT_TYPES = [
  "trial_start",
  "choice_click",
  "pause_start",
  "pause_end",
  "guard_confirm",
  "guard_return",
  "visibility_hidden",
  "visibility_visible",
  "window_blur",
  "window_focus",
  "page_hide",
  "save_failed",
  "trial_saved",
  "signal_shown", "report_click", "viewport_change", "attempt_resumed",
  "buffer_ready", "buffer_wait", "buffer_end",
] as const;

export type TrialEventType = (typeof TRIAL_EVENT_TYPES)[number];

export type Viewport = { width: number; height: number };
export type QuizOrder = Record<string, readonly number[]>;
export type QuizResponse = {
  // Zero-based canonical option ID (answer) and screen positions.
  optionOrder?: readonly number[];
  displayPosition?: number;
  correctPosition?: number;
  question: string; answer: number; correct: boolean; receivedAt: string;
};

export interface TrialEvent {
  sequence: number;
  eventType: TrialEventType;
  elapsedTimeMs: number;
  activeTimeMs: number;
  signalStep: number;
  card?: CardOption;
  pagePersisted?: boolean;
  viewportWidth?: number;
  viewportHeight?: number;
  signal?: CardOption;
  reportB?: number;
  bufferThrough?: number;
}

export interface TrialEventBatch {
  participantId: string;
  trialIndex: number;
  isPractice: boolean;
  attemptId: string;
  events: TrialEvent[];
}

export interface RecordedTrialEvent extends TrialEvent, Omit<TrialEventBatch, "events"> {
  id?: number; // Supabase identity. Local records use the attempt and sequence.
  receivedAt: string;
}

export interface TrialSubmissionPayload {
  participantId: string;
  attemptId?: string;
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
  attemptId?: string | null;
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
  stakeArm?: StakeArm | null;
  discountFactor?: number | null; // Absent for legacy linear-fee rounds.
  costPerSignal: number | null;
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

export interface BsrTarget {
  bsrStepProbability: number;
  bsrTargetStep: number;
}

export interface PayoutSummary extends Partial<BsrTarget> {
  bsrMethod?: "geometric_signal" | "uniform_time";
  bsrObservedCount?: number;
  bsrEvalStep?: number;
  bsrUsedFallback?: boolean;
  bsrReportStep?: number | null;
  bsrReportTimeMs?: number | null;
  basePay: number;
  choiceTrialIndex: number;
  choiceTrialChosenCard: CardOption;
  choiceTrialTrueState: CardOption;
  choiceTrialCorrect: boolean;
  choiceTrialSignalsCount: number;
  choiceTrialStake: number;
  choiceTrialSignalCostTotal: number | null;
  choiceTrialDiscountFactor?: number | null;
  choiceTrialPrizeAtStop?: number | null;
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
  basePay?: number;
  id: string;
  externalId: string;
  platform: PlatformSource;
  language: ExperimentLanguage;
  studyId: string | null;
  sessionId: string | null;
  beliefIncentiveArm: BeliefIncentiveArm;
  stakeArm?: StakeArm | null;
  prngSeed: string;
  trialSchedule: PlannedTrial[];
  studyVersion?: string;
  clientContext?: Viewport & { basePay?: number; languages: ExperimentLanguage[]; quizOrder?: QuizOrder; bsrTarget?: BsrTarget };
  quizResponses?: QuizResponse[];
  quizPassedAt?: string | null;
  quizAttempts: number;
  consentAcceptedAt: string | null;
  completedAt: string | null;
  payoutSummary: PayoutSummary | null;
  createdAt: string;
}

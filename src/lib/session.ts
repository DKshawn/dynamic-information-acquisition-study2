import type { BeliefIncentiveArm, ParticipantRecord, PlannedTrial, SavedTrialRecord } from "@/types/experiment";

export const studyVersion = "study2-v2";
export function quizKey(arm: BeliefIncentiveArm) {
  return { q1: 1, tilt: 0, q2: 2, q3: 0, q4: 1,
    ...(arm === "incentivized" ? { q5_inc: 1 } : { q5_noinc: 0 }) };
}

export function visibleTrial(t?: PlannedTrial) {
  if (!t) return null;
  const { trueState: _hidden, signals: _buffer, ...publicFields } = t;
  return { ...publicFields, signals: [] };
}

export function matches(a: PlannedTrial, b: Pick<SavedTrialRecord, "trialIndex" | "isPractice">) {
  return a.isPractice === b.isPractice && a.trialIndex === b.trialIndex;
}

export function validSchedule(p: ParticipantRecord, saved: SavedTrialRecord[]) {
  return !!p.quizPassedAt && !!p.consentAcceptedAt &&
    saved.length === p.trialSchedule.length &&
    p.trialSchedule.filter(t => !t.isPractice).length >= 2 &&
    p.trialSchedule.every((t, i) => matches(t, saved[i]) && t.conditionId === saved[i].conditionId);
}

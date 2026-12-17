import type { ParticipantRecord, PlannedTrial, SavedTrialRecord } from "@/types/experiment";

export const studyVersion = "study2-v2";
export const quizKey = {
  bag_mix: 1, replacement: 0, q2: 2, prize_drop: 0, q4: 1, slider_meaning: 1,
} as const;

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

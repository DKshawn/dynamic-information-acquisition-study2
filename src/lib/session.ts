import type { QuizOrder, ParticipantRecord, PlannedTrial, SavedTrialRecord } from "@/types/experiment";

export const studyVersion = "study2-v2";
export const quizKey = {
  bag_mix: 1, replacement: 0, q2: 2, prize_drop: 0, q4: 1, slider_meaning: 1,
} as const;

// The quiz log is saved atomically with its revision, including the terminal answer.
export function quizStop(platform: ParticipantRecord["platform"], responses: ParticipantRecord["quizResponses"]) {
  if (platform !== "prolific") return;
  const wrong = new Set<string>();
  for (const r of responses ?? []) {
    if (r.correct) continue;
    if (wrong.has(r.question)) return r;
    wrong.add(r.question);
  }
}

// Each permutation maps the displayed positions to the original translation indices.
const permutations = [
  [0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0],
] as const;

export function makeQuizOrder(randomIndex: (limit: number) => number): QuizOrder {
  return Object.fromEntries(Object.keys(quizKey).map(id =>
    [id, permutations[randomIndex(permutations.length)]]
  ));
}

// Participants registered before option randomization keep their original layout.
export const fixedQuizOrder = makeQuizOrder(() => 0);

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

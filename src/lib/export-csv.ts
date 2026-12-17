import type {
  ParticipantRecord, PayoutSummary, SavedTrialRecord,
} from "@/types/experiment";
import { posteriorFromBalance, isBsrWin } from "@/lib/bayesian";
import { quizKey, quizStop } from "@/lib/session";
import { discountedPrize } from "@/lib/choice";
import { exportParticipants, exportTrialEvents, exportTrials } from "@/lib/storage";

function csvCell(value: unknown): string {
  if (value == null) return "";
  let text = typeof value === "object" ? JSON.stringify(value) : String(value);
  // Quote potential spreadsheet formulas in text fields, never negative numbers.
  if (typeof value === "string" && /^(?:[\t\r\n]|\s*[=+@-])/.test(text)) text = "'" + text;
  return /[,"\r\n]/.test(text) ? '"' + text.replaceAll('"', '""') + '"' : text;
}

// The explicit column order also gives empty tables their full headers.
async function csv<T>(name: string, rows: AsyncGenerator<T>, keys: (keyof T & string)[]) {
  const header = keys.map(key => key.replace(/[A-Z]/g, c => "_" + c.toLowerCase())).join(",");
  const encoder = new TextEncoder();
  // Resolve the initial database request before returning an HTTP success.
  let next = await rows.next();
  let chunk = header + "\r\n";
  const stream = new ReadableStream<Uint8Array>({
    async pull(controller) {
      while (!next.done && chunk.length < 65536) {
        const row = next.value;
        chunk += keys.map(k => csvCell(row[k])).join(",") + "\r\n";
        next = await rows.next();
      }
      if (chunk) controller.enqueue(encoder.encode(chunk));
      chunk = "";
      if (next.done) controller.close();
    },
    async cancel() { await rows.return(undefined); },
  });
  return new Response(stream, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${name}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}

const bsrKeys = [
  "beliefTrialIndex", "beliefEvalTimeMs", "beliefReportAtEval", "beliefTrialTrueState",
  "bsrMethod", "bsrStepProbability", "bsrTargetStep", "bsrObservedCount",
  "bsrEvalStep", "bsrUsedFallback", "bsrReportStep", "bsrReportTimeMs",
  "bsrScore", "bsrRandomDraw", "bsrWon",
] as const;

function bsrFields(payout?: PayoutSummary | null) {
  const draw = payout?.beliefIncentiveArm === "incentivized" ? payout : null;
  return {
    beliefTrialIndex: draw?.beliefTrialIndex,
    beliefEvalTimeMs: draw?.beliefEvalTimeMs,
    beliefReportAtEval: draw?.beliefReportAtEval,
    beliefTrialTrueState: draw?.beliefTrialTrueState,
    bsrMethod: draw?.bsrMethod ?? (draw?.beliefEvalTimeMs != null ? "uniform_time" : null),
    bsrStepProbability: draw?.bsrStepProbability,
    bsrTargetStep: draw?.bsrTargetStep,
    bsrObservedCount: draw?.bsrObservedCount,
    bsrEvalStep: draw?.bsrEvalStep,
    bsrUsedFallback: draw?.bsrUsedFallback,
    bsrReportStep: draw?.bsrReportStep,
    bsrReportTimeMs: draw?.bsrReportTimeMs,
    bsrScore: draw?.bsrScore,
    bsrRandomDraw: draw?.bsrRandomDraw,
    bsrWon: draw?.bsrRandomDraw != null && draw.bsrScore != null
      ? isBsrWin(draw.bsrRandomDraw, draw.bsrScore) : null,
  };
}

// Keep legacy quiz results separate from the revised questions.
const quizItems = ["bag_mix", "replacement", "q1", "tilt", "q2", "q3", "prize_drop", "q4", "slider_meaning", "q5_inc", "q5_noinc"] as const;
const quizColumns = quizItems.flatMap(q => [
  `${q}_first_answer`, `${q}_first_correct`, `${q}_responses`,
] as const);
const randomizedColumns = (Object.keys(quizKey) as (keyof typeof quizKey)[]).flatMap(q => [
  `${q}_option_order`, `${q}_correct_option_id`, `${q}_correct_position`,
  `${q}_first_option_id`, `${q}_selected_positions`, `${q}_selected_option_ids`,
] as const);

function quizFields(person: ParticipantRecord) {
  const fields: Record<string, number | boolean | number[] | undefined> = {};
  for (const q of quizItems) {
    const items = person.quizResponses?.filter(r => r.question === q) ?? [];
    // Export assigned order even for questions that have not been answered.
    const order = person.clientContext?.quizOrder?.[q] ?? items[0]?.optionOrder;
    if (order && q in quizKey) {
      const correctId = quizKey[q as keyof typeof quizKey];
      fields[q + "_option_order"] = order.map(id => id + 1);
      fields[q + "_correct_option_id"] = correctId + 1;
      fields[q + "_correct_position"] = order.indexOf(correctId) + 1;
    }
    if (!items.length) continue;
    const positions = items.map(r => (r.displayPosition ?? r.answer) + 1);
    fields[q + "_first_answer"] = positions[0];
    fields[q + "_first_correct"] = items[0].correct;
    fields[q + "_responses"] = items.length;
    fields[q + "_first_option_id"] = items[0].answer + 1;
    fields[q + "_selected_positions"] = positions;
    fields[q + "_selected_option_ids"] = items.map(r => r.answer + 1);
  }
  return fields as Record<typeof quizColumns[number] | typeof randomizedColumns[number],
    number | boolean | number[] | undefined>;
}

async function* participantRows() {
  for await (const p of exportParticipants()) {
    const s = p.payoutSummary;
    const stop = quizStop(p.platform, p.quizResponses);
    yield {
      ...p,
      plannedMainRounds: p.trialSchedule?.filter(t => !t.isPractice).length,
      ...quizFields(p),
      quizStatus: p.quizPassedAt ? "passed" : stop ? "return_requested" : "pending",
      returnReason: stop ? "quiz_two_incorrect" : null,
      returnQuestion: stop?.question,
      returnRequestedAt: stop?.receivedAt,
      quizOrderRandomized: !!p.clientContext?.quizOrder,
      language: p.language ?? "en",
      viewportWidth: p.clientContext?.width,
      viewportHeight: p.clientContext?.height,
      languageHistory: p.clientContext?.languages,
      displayCurrency: p.language === "ja" ? "JPY" : "USD",
      quizErrors: p.quizResponses?.filter(r => !r.correct).length,
      basePay: s?.basePay ?? p.basePay,
      choiceBonus: p.choiceBonus ?? s?.choiceBonus,
      beliefBonus: p.beliefBonus ?? s?.beliefBonus,
      totalPay: p.totalPay ?? s?.totalPay,
      choiceBonusTrialIndex: p.choiceBonusTrialIndex ?? s?.choiceTrialIndex,
      beliefBonusTrialIndex: p.beliefBonusTrialIndex ?? s?.beliefTrialIndex,
      choiceTrialIndex: s?.choiceTrialIndex,
      choiceTrialChosenCard: s?.choiceTrialChosenCard,
      choiceTrialTrueState: s?.choiceTrialTrueState,
      choiceTrialCorrect: s?.choiceTrialCorrect,
      choiceTrialSignalsCount: s?.choiceTrialSignalsCount,
      choiceTrialStake: s?.choiceTrialStake,
      choiceTrialSignalCostTotal: s?.choiceTrialSignalCostTotal,
      choiceTrialDiscountFactor: s?.choiceTrialDiscountFactor,
      choiceTrialPrizeAtStop: s?.choiceTrialPrizeAtStop,
      ...bsrFields(s),
    };
  }
}

const conditionKeys = [
  "conditionId", "repSet", "priorStrength", "favoredCard", "priorB", "signalDiagnosticity",
  "supplyMode", "refreshIntervalMs", "stakeArm", "stakeLevel", "stakeAmount",
  "payoffRule", "discountFactor", "costPerSignal", "trueState",
] as const;

function prizeAt(t: SavedTrialRecord, step: number) {
  return t.discountFactor == null ? null : discountedPrize(t.stakeAmount, t.discountFactor, step);
}

function occurrenceKeys(p: Pick<ParticipantRecord, "trialSchedule">) {
  const counts = new Map<string, number>();
  const orders = new Map<number, number>();
  for (const t of p.trialSchedule ?? []) {
    if (t.isPractice) continue;
    const n = (counts.get(t.conditionId) ?? 0) + 1;
    counts.set(t.conditionId, n);
    orders.set(t.trialIndex, n);
  }
  return orders;
}

async function* scheduleRows() {
  for await (const p of exportParticipants()) {
    const orders = occurrenceKeys(p);
    for (const t of p.trialSchedule) {
      yield {
        ...t, plannedMainRounds: orders.size, occurrence: t.isPractice ? null : orders.get(t.trialIndex), participantId: p.id, beliefIncentiveArm: p.beliefIncentiveArm,
        payoffRule: t.discountFactor == null ? "linear" : "multiplicative",
        signalsGenerated: t.signals,
      };
    }
  }
}

async function* trialRows() {
  const people = new Map<string, Pick<ParticipantRecord, "beliefIncentiveArm" | "payoutSummary"> & { orders: Map<number, number> }>();
  for await (const p of exportParticipants()) {
    people.set(p.id, { orders: occurrenceKeys(p), beliefIncentiveArm: p.beliefIncentiveArm, payoutSummary: p.payoutSummary });
  }
  for await (const t of exportTrials()) {
    const person = people.get(t.participantId);
    const s = person?.payoutSummary;
    // Practice and main rounds share index numbers. Only main rounds can pay.
    const selected = (index?: number | null) =>
      index == null ? null : !t.isPractice && t.trialIndex === index;
    const choice = selected(s?.choiceTrialIndex);
    const belief = selected(s?.beliefTrialIndex);
    const b = t.signalsObserved.filter(x => x.signal === "B").length;
    const a = t.signalsObservedCount - b;
    const prizeAtStop = prizeAt(t, t.signalsObservedCount);
    yield {
      ...t,
      plannedMainRounds: person?.orders.size,
      occurrence: t.isPractice ? null : person?.orders.get(t.trialIndex),
      clicked: t.sliderEvents.length > 0,
      revised: t.committedRevisions.length > 0,
      committedRevisionsCount: t.committedRevisions.length,
      sliderEventsCount: t.sliderEvents.length,
      beliefIncentiveArm: person?.beliefIncentiveArm,
      signalsACount: a, signalsBCount: b, netSignalsB: b - a,
      payoffRule: t.discountFactor == null ? "linear" : "multiplicative",
      prizeBeforeDiscount: t.discountFactor == null ? null : t.stakeAmount,
      prizeAtStop,
      prizeReductionTotal: prizeAtStop == null ? null : Number((t.stakeAmount - prizeAtStop).toFixed(2)),
      signalCostTotal: t.costPerSignal == null ? null : Number((t.costPerSignal * t.signalsObservedCount).toFixed(4)),
      relativeSignalCost: t.costPerSignal != null && t.stakeAmount > 0 ? t.costPerSignal / t.stakeAmount : null,
      firstRevisionMs: t.committedRevisions[0]?.tMs,
      lastRevisionMs: t.committedRevisions.at(-1)?.tMs,
      choiceReportMismatch: t.finalReport === 0.5 ? null : (t.finalReport > 0.5) !== (t.chosenCard === "B"),
      isChoiceBonusTrial: choice,
      isBeliefBonusTrial: belief,
      choiceBonus: choice ? s?.choiceBonus : null,
      beliefBonus: belief ? s?.beliefBonus : null,
      ...bsrFields(belief ? s : null),
    };
  }
}

const trialKeys = ["participantId", "trialIndex", "isPractice", "attemptId"] as const;

function trialKey(t: SavedTrialRecord) {
  return {
    participantId: t.participantId, trialIndex: t.trialIndex,
    isPractice: t.isPractice, attemptId: t.attemptId, trialId: t.id, stakeArm: t.stakeArm,
  };
}

// Use the recorded step for events that share a rounded millisecond with a signal.
function posteriors(t: SavedTrialRecord) {
  let balance = 0;
  return [t.priorB, ...t.signalsObserved.map(s => {
    balance += s.signal === "B" ? 1 : -1;
    return posteriorFromBalance(t.priorB, balance, t.signalDiagnosticity);
  })];
}

async function* signalRows() {
  for await (const t of exportTrials()) {
    const posterior = posteriors(t);
    const key = trialKey(t);
    for (const signal of t.signalsObserved) {
      yield { ...key, ...signal, bayesianB: posterior[signal.step], remainingPrize: prizeAt(t, signal.step) };
    }
  }
}

async function* sliderRows() {
  for await (const t of exportTrials()) {
    const key = trialKey(t);
    for (const [i, event] of t.sliderEvents.entries()) {
      yield { ...key, sequence: i + 1, ...event };
    }
  }
}

async function* revisionRows() {
  for await (const t of exportTrials()) {
    const posterior = posteriors(t);
    const key = trialKey(t);
    let previousValue = t.priorB;
    for (const [i, revision] of t.committedRevisions.entries()) {
      yield {
        ...key, sequence: i + 1, ...revision, previousValue,
        change: Number((revision.value - previousValue).toFixed(4)),
        bayesianB: posterior[revision.signalStep],
        remainingPrize: prizeAt(t, revision.signalStep),
      };
      previousValue = revision.value;
    }
  }
}

// Validate the entire batch before returning any payment rows. USD only.
async function prolificBonuses(studyId?: string) {
  const error = (message: string, status = 409) =>
    Response.json({ error: message }, { status, headers: { "Cache-Control": "no-store" } });
  if (!studyId || !/^[a-zA-Z0-9_-]{1,128}$/.test(studyId)) return error("Enter one Prolific Study ID.", 400);
  const submissions = new Set<string>();
  const participants = new Set<string>();
  const lines = ["submission_id,bonus_amount"];
  for await (const p of exportParticipants()) {
    if (p.platform !== "prolific" || p.studyId !== studyId || !p.completedAt) continue;
    const s = p.payoutSummary;
    const id = p.sessionId?.trim();
    const pid = p.externalId.trim().toLowerCase();
    if (!s || !pid || !id || !/^[a-z0-9][a-z0-9_-]{0,127}$/i.test(id) ||
        submissions.has(id.toLowerCase()) || participants.has(pid)) {
      return error("Missing or duplicate submission, participant or payout. Check participants.csv.");
    }
    submissions.add(id.toLowerCase());
    participants.add(pid);
    const amounts = [s.choiceBonus, s.beliefBonus, s.basePay, s.totalPay];
    const [choice, belief, base, total] = amounts.map(v => Math.round(v * 100));
    if (amounts.some(v => !Number.isFinite(v) || v < 0 || Math.round(v * 100) / 100 !== v) ||
        choice + belief + base !== total || choice > 1200 || ![0, 100, 200].includes(belief)) {
      return error("Inconsistent payout. Check participants.csv.");
    }
    if (choice + belief > 0) lines.push(id + "," + ((choice + belief) / 100).toFixed(2));
  }
  if (lines.length === 1) return error("No completed submissions with a positive bonus for this study.", 404);
  return new Response(lines.join("\r\n") + "\r\n", { headers: {
    "Content-Type": "text/csv; charset=utf-8",
    "Content-Disposition": 'attachment; filename="prolific_bonus.csv"',
    "Cache-Control": "no-store",
  } });
}

export function downloadCsv(table: string, limit?: number, studyId?: string) {
  switch (table) {
    case "prolific_bonus": return prolificBonuses(studyId);
    case "participants":
      return csv(table, participantRows(), [
        "id", "externalId", "platform", "language", "studyId", "sessionId", "beliefIncentiveArm", "stakeArm",
        "quizAttempts", "completedAt", "basePay", "choiceBonus", "beliefBonus", "totalPay", "createdAt",
        "consentAcceptedAt", "choiceBonusTrialIndex", "beliefBonusTrialIndex",
        "choiceTrialIndex", "choiceTrialChosenCard", "choiceTrialTrueState", "choiceTrialCorrect",
        "choiceTrialSignalsCount", "choiceTrialStake", "choiceTrialSignalCostTotal",
        "choiceTrialDiscountFactor", "choiceTrialPrizeAtStop", ...bsrKeys,
        "studyVersion", "plannedMainRounds", "viewportWidth", "viewportHeight", "languageHistory", "displayCurrency",
        "quizPassedAt", "quizStatus", "returnReason", "returnQuestion", "returnRequestedAt", "quizErrors", "quizResponses", ...quizColumns, "quizOrderRandomized", ...randomizedColumns,
        "prngSeed", "trialSchedule", "payoutSummary",
      ]);
    case "trials":
      return csv(table, trialRows(), [
        "participantId", "attemptId", "trialIndex", "isPractice", "plannedMainRounds", ...conditionKeys,
        "signalsObservedCount", "finalReport", "stoppingTimeMs", "chosenCard",
        "mismatchGuardCount", "mismatchConfirmed", "isCorrect", "choiceNetPayoff", "bayesianFinalB",
        "committedRevisionsCount", "committedRevisions", "signalsObserved", "sliderEvents", "createdAt",
        "id", "signalsGenerated", "beliefIncentiveArm", "sliderEventsCount",
        "prizeBeforeDiscount", "prizeAtStop", "prizeReductionTotal",
        "signalsACount", "signalsBCount", "netSignalsB", "signalCostTotal", "relativeSignalCost",
        "firstRevisionMs", "lastRevisionMs", "choiceReportMismatch",
        "occurrence", "clicked", "revised", "isChoiceBonusTrial", "isBeliefBonusTrial", "choiceBonus", "beliefBonus", ...bsrKeys,
      ]);
    case "trial_events":
      return csv(table, exportTrialEvents(limit), [
        ...trialKeys, "sequence", "eventType", "elapsedTimeMs", "activeTimeMs",
        "signalStep", "card", "pagePersisted", "receivedAt", "id",
        "viewportWidth", "viewportHeight", "signal", "reportB", "bufferThrough",
      ]);
    case "trial_schedule":
      return csv(table, scheduleRows(), [
        "participantId", "trialIndex", "isPractice", "plannedMainRounds", "beliefIncentiveArm", ...conditionKeys, "signalsGenerated", "occurrence",
      ]);
    case "signals":
      return csv(table, signalRows(), [...trialKeys, "trialId", "stakeArm", "step", "signal", "arrivedAtMs", "bayesianB", "remainingPrize"]);
    case "slider_events":
      return csv(table, sliderRows(), [...trialKeys, "trialId", "stakeArm", "sequence", "tMs", "eventType", "value", "signalStep"]);
    case "committed_revisions":
      return csv(table, revisionRows(), [
        ...trialKeys, "trialId", "stakeArm", "sequence", "tMs", "value", "signalStep", "previousValue", "change", "bayesianB", "remainingPrize",
      ]);
    default:
      return Response.json({ error: "Unknown CSV table" }, { status: 400, headers: { "Cache-Control": "no-store" } });
  }
}

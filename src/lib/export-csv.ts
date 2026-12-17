import type {
  ParticipantRecord, PayoutSummary, SavedTrialRecord,
} from "@/types/experiment";
import { posteriorFromBalance, isBsrWin } from "@/lib/bayesian";
import { discountedPrize } from "@/lib/choice";
import { exportParticipants, exportTrialEvents, exportTrials, participantSummaries } from "@/lib/storage";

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
  "bsrScore", "bsrRandomDraw", "bsrWon",
] as const;

function bsrFields(payout?: PayoutSummary | null) {
  const draw = payout?.beliefIncentiveArm === "incentivized" ? payout : null;
  return {
    beliefTrialIndex: draw?.beliefTrialIndex,
    beliefEvalTimeMs: draw?.beliefEvalTimeMs,
    beliefReportAtEval: draw?.beliefReportAtEval,
    beliefTrialTrueState: draw?.beliefTrialTrueState,
    bsrScore: draw?.bsrScore,
    bsrRandomDraw: draw?.bsrRandomDraw,
    bsrWon: draw?.bsrRandomDraw != null && draw.bsrScore != null
      ? isBsrWin(draw.bsrRandomDraw, draw.bsrScore) : null,
  };
}

async function* participantRows() {
  for await (const p of exportParticipants()) {
    const s = p.payoutSummary;
    yield {
      ...p,
      language: p.language ?? "en",
      basePay: p.basePay ?? s?.basePay,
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

async function* scheduleRows() {
  for await (const p of exportParticipants()) {
    for (const t of p.trialSchedule) {
      yield {
        ...t, participantId: p.id, beliefIncentiveArm: p.beliefIncentiveArm,
        payoffRule: t.discountFactor == null ? "linear" : "multiplicative",
        signalsGenerated: t.signals,
      };
    }
  }
}

async function* trialRows() {
  const people = new Map<string, Pick<ParticipantRecord, "beliefIncentiveArm" | "payoutSummary">>();
  for await (const p of participantSummaries()) {
    people.set(p.id, { beliefIncentiveArm: p.beliefIncentiveArm, payoutSummary: p.payoutSummary });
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

export function downloadCsv(table: string, limit?: number) {
  switch (table) {
    case "participants":
      return csv(table, participantRows(), [
        "id", "externalId", "platform", "language", "studyId", "sessionId", "beliefIncentiveArm", "stakeArm",
        "quizAttempts", "completedAt", "basePay", "choiceBonus", "beliefBonus", "totalPay", "createdAt",
        "consentAcceptedAt", "choiceBonusTrialIndex", "beliefBonusTrialIndex",
        "choiceTrialIndex", "choiceTrialChosenCard", "choiceTrialTrueState", "choiceTrialCorrect",
        "choiceTrialSignalsCount", "choiceTrialStake", "choiceTrialSignalCostTotal",
        "choiceTrialDiscountFactor", "choiceTrialPrizeAtStop", ...bsrKeys,
        "prngSeed", "trialSchedule", "payoutSummary",
      ]);
    case "trials":
      return csv(table, trialRows(), [
        "participantId", "attemptId", "trialIndex", "isPractice", ...conditionKeys,
        "signalsObservedCount", "finalReport", "stoppingTimeMs", "chosenCard",
        "mismatchGuardCount", "mismatchConfirmed", "isCorrect", "choiceNetPayoff", "bayesianFinalB",
        "committedRevisionsCount", "committedRevisions", "signalsObserved", "sliderEvents", "createdAt",
        "id", "signalsGenerated", "beliefIncentiveArm", "sliderEventsCount",
        "prizeBeforeDiscount", "prizeAtStop", "prizeReductionTotal",
        "signalsACount", "signalsBCount", "netSignalsB", "signalCostTotal", "relativeSignalCost",
        "firstRevisionMs", "lastRevisionMs", "choiceReportMismatch",
        "isChoiceBonusTrial", "isBeliefBonusTrial", "choiceBonus", "beliefBonus", ...bsrKeys,
      ]);
    case "trial_events":
      return csv(table, exportTrialEvents(limit), [
        ...trialKeys, "sequence", "eventType", "elapsedTimeMs", "activeTimeMs",
        "signalStep", "card", "pagePersisted", "receivedAt", "id",
      ]);
    case "trial_schedule":
      return csv(table, scheduleRows(), [
        "participantId", "trialIndex", "isPractice", "beliefIncentiveArm", ...conditionKeys, "signalsGenerated",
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

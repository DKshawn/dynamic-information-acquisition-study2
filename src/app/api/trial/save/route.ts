import { isDeepStrictEqual } from "node:util";
import { visibleTrial } from "@/lib/session";
import { NextRequest, NextResponse } from "next/server";
import { choicePayoff } from "@/lib/choice";
import { signalAt } from "@/lib/signal-stream";
import { computeBayesianPosteriorB } from "@/lib/bayesian";
import { isUuid } from "@/lib/trial-events";
import {
  DuplicateTrialError,
  getParticipantById,
  getTrialForParticipant,
  saveTrialRecord,
} from "@/lib/storage";
import {
  CommittedRevision,
  ObservedSignalEvent,
  SavedTrialRecord,
  SliderLogEvent,
} from "@/types/experiment";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const participantId =
      typeof body.participantId === "string" ? body.participantId.trim() : "";
    if (!participantId) {
      return NextResponse.json(
        { error: "Invalid participantId" },
        { status: 400 }
      );
    }

    if (
      typeof body.isPractice !== "boolean" ||
      !Number.isInteger(body.trialIndex)
    ) {
      return NextResponse.json(
        { error: "Invalid trial identifier" },
        { status: 400 }
      );
    }

    const attemptId = body.attemptId;
    if (!isUuid(attemptId)) {
      return NextResponse.json({ error: "Invalid attemptId" }, { status: 400 });
    }

    if (body.chosenCard !== "A" && body.chosenCard !== "B") {
      return NextResponse.json(
        { error: "chosenCard must be 'A' or 'B'" },
        { status: 400 }
      );
    }

    const finalReport = Number(body.finalReport);
    if (typeof body.finalReport !== "number" || !Number.isFinite(finalReport) || finalReport < 0 || finalReport > 1) {
      return NextResponse.json(
        { error: "finalReport must be between 0 and 1" },
        { status: 400 }
      );
    }

    const stoppingTimeMsRaw = Number(body.stoppingTimeMs);
    if (!Number.isInteger(body.stoppingTimeMs) || stoppingTimeMsRaw < 1 || stoppingTimeMsRaw > 2147483647) {
      return NextResponse.json(
        { error: "Invalid stoppingTimeMs" },
        { status: 400 }
      );
    }

    const participant = await getParticipantById(participantId);
    if (!participant) {
      return NextResponse.json(
        { error: "Participant not found" },
        { status: 404 }
      );
    }

    if (!participant.quizPassedAt) {
      return NextResponse.json({ error: "Complete the quiz first" }, { status: 409 });
    }

    const planned = participant.trialSchedule.find(
      (t) => t.isPractice === body.isPractice && t.trialIndex === body.trialIndex
    );
    if (!planned) {
      return NextResponse.json(
        { error: "Planned trial not found in participant schedule" },
        { status: 404 }
      );
    }

    const index = participant.trialSchedule.indexOf(planned);
    const previous = participant.trialSchedule[index - 1];
    if (previous && !await getTrialForParticipant(participant.id, previous.isPractice, previous.trialIndex)) {
      return NextResponse.json({ error: "Earlier trial missing" }, { status: 409 });
    }

    if (
      !Array.isArray(body.signalsObserved) ||
      (planned.discountFactor == null && body.signalsObserved.length > planned.signals.length)
    ) {
      return NextResponse.json(
        { error: "Invalid signalsObserved payload" },
        { status: 400 }
      );
    }

    const validatedSignals: ObservedSignalEvent[] = [];
    for (let i = 0; i < body.signalsObserved.length; i++) {
      const ev = body.signalsObserved[i];
      const signal = planned.signals[i] ?? signalAt(participant.prngSeed, planned, i + 1);
      if (
        !ev ||
        ev.step !== i + 1 ||
        ev.signal !== signal ||
        !Number.isInteger(ev.arrivedAtMs) ||
        (planned.refreshIntervalMs != null && ev.arrivedAtMs < (i + 1) * planned.refreshIntervalMs) ||
        Number(ev.arrivedAtMs) < (validatedSignals[i - 1]?.arrivedAtMs ?? 0) ||
        Number(ev.arrivedAtMs) > stoppingTimeMsRaw
      ) {
        return NextResponse.json(
          { error: "signalsObserved does not match server schedule" },
          { status: 400 }
        );
      }
      validatedSignals.push({
        step: i + 1,
        signal,
        arrivedAtMs: Math.round(Number(ev.arrivedAtMs)),
      });
    }

    if (
      !Array.isArray(body.sliderEvents) ||
      !Array.isArray(body.committedRevisions)
    ) {
      return NextResponse.json(
        { error: "Invalid slider event arrays" },
        { status: 400 }
      );
    }

    const nObserved = validatedSignals.length;
    const validatedSliderEvents: SliderLogEvent[] = [];
    for (const ev of body.sliderEvents) {
      const val = Number(ev?.value);
      const tMs = Number(ev?.tMs);
      const step = Number(ev?.signalStep);
      const et = ev?.eventType;
      const prev = validatedSliderEvents.at(-1);
      if (et !== "commit" || typeof ev.value !== "number" ||
        !Number.isFinite(val) || val < 0 || val > 1 || Number(val.toFixed(2)) !== val ||
        !Number.isInteger(ev.tMs) || tMs < (prev?.tMs ?? 0) || tMs > stoppingTimeMsRaw ||
        !Number.isInteger(ev.signalStep) || step < (prev?.signalStep ?? 0) || step > nObserved ||
        tMs < (validatedSignals[step - 1]?.arrivedAtMs ?? 0) ||
        tMs > (validatedSignals[step]?.arrivedAtMs ?? stoppingTimeMsRaw)) {
        return NextResponse.json({ error: "Invalid report timing or step" }, { status: 400 });
      }
      validatedSliderEvents.push({ tMs, eventType: et, value: val, signalStep: step });
    }

    // Including ties in the same millisecond, click order and step are authoritative.
    const validatedRevisions: CommittedRevision[] = [];
    let effective: number = planned.priorB;
    for (const { tMs, signalStep, value } of validatedSliderEvents) {
      if (value === effective) continue;
      validatedRevisions.push({ tMs, signalStep, value });
      effective = value;
    }
    if (effective !== finalReport || !isDeepStrictEqual(body.committedRevisions, validatedRevisions)) {
      return NextResponse.json({ error: "Reports do not match clicks" }, { status: 400 });
    }

    const isCorrect = body.chosenCard === planned.trueState;
    const choiceNetPayoff = choicePayoff(planned, nObserved, isCorrect);
    const bayesianFinalB = computeBayesianPosteriorB(
      planned.priorB,
      validatedSignals,
      planned.signalDiagnosticity
    );

    const record: SavedTrialRecord = {
      participantId: participant.id,
      attemptId: attemptId?.toLowerCase() ?? null,
      trialIndex: planned.trialIndex,
      isPractice: planned.isPractice,
      conditionId: planned.conditionId,
      repSet: planned.repSet,
      priorStrength: planned.priorStrength,
      favoredCard: planned.favoredCard,
      priorB: planned.priorB,
      signalDiagnosticity: planned.signalDiagnosticity,
      supplyMode: planned.supplyMode,
      refreshIntervalMs: planned.refreshIntervalMs,
      stakeLevel: planned.stakeLevel,
      stakeAmount: planned.stakeAmount,
      stakeArm: planned.stakeArm,
      discountFactor: planned.discountFactor,
      costPerSignal: planned.costPerSignal,
      trueState: planned.trueState,
      signalsGenerated: nObserved > planned.signals.length
        ? validatedSignals.map(s => s.signal) : planned.signals,
      signalsObservedCount: nObserved,
      signalsObserved: validatedSignals,
      sliderEvents: validatedSliderEvents,
      committedRevisions: validatedRevisions,
      finalReport: Number(finalReport.toFixed(4)),
      stoppingTimeMs: Math.max(1, Math.round(stoppingTimeMsRaw)),
      chosenCard: body.chosenCard,
      mismatchGuardCount: Math.max(
        0,
        Math.round(Number(body.mismatchGuardCount ?? 0)) || 0
      ),
      mismatchConfirmed: Boolean(body.mismatchConfirmed ?? false),
      isCorrect,
      choiceNetPayoff,
      bayesianFinalB: Number(bayesianFinalB.toFixed(5)),
      createdAt: new Date().toISOString(),
    };

    const reply = (r: SavedTrialRecord, replayed = false) => NextResponse.json({
      ok: true, replayed, chosenCard: r.chosenCard, trueState: r.trueState,
      signalsObserved: r.signalsObserved, isCorrect: r.isCorrect, choiceNetPayoff: r.choiceNetPayoff,
      bayesianFinalB: r.bayesianFinalB,
      nextTrial: visibleTrial(participant.trialSchedule[index + 1]),
    });
    try {
      if (!participant.completedAt) {
        await saveTrialRecord(record);
        return reply(record);
      }
    } catch (err) {
      if (!(err instanceof DuplicateTrialError)) throw err;
    }
    const first = await getTrialForParticipant(participant.id, planned.isPractice, planned.trialIndex);
    if (!first) return NextResponse.json({ error: "Trial unavailable" }, { status: 409 });
    if (first.attemptId === record.attemptId && first.chosenCard === record.chosenCard &&
      first.stoppingTimeMs === record.stoppingTimeMs &&
      isDeepStrictEqual(first.signalsObserved, record.signalsObserved) &&
      isDeepStrictEqual(first.sliderEvents, record.sliderEvents)) return reply(first, true);
    return NextResponse.json({ error: "First choice retained. Resume your session." }, { status: 409 });
  } catch (err) {
    console.error("Error in /api/trial/save:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Internal server error" },
      { status: 500 }
    );
  }
}

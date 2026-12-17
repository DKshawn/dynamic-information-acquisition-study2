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
    if (attemptId != null && !isUuid(attemptId)) {
      return NextResponse.json({ error: "Invalid attemptId" }, { status: 400 });
    }

    if (body.chosenCard !== "A" && body.chosenCard !== "B") {
      return NextResponse.json(
        { error: "chosenCard must be 'A' or 'B'" },
        { status: 400 }
      );
    }

    const finalReport = Number(body.finalReport);
    if (!Number.isFinite(finalReport) || finalReport < 0 || finalReport > 1) {
      return NextResponse.json(
        { error: "finalReport must be between 0 and 1" },
        { status: 400 }
      );
    }

    const stoppingTimeMsRaw = Number(body.stoppingTimeMs);
    if (!Number.isFinite(stoppingTimeMsRaw) || stoppingTimeMsRaw < 0) {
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

    if (participant.completedAt) {
      return NextResponse.json(
        { error: "Session has already been completed." },
        { status: 409 }
      );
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

    const existing = await getTrialForParticipant(
      participant.id,
      planned.isPractice,
      planned.trialIndex
    );
    if (existing) {
      return NextResponse.json(
        { error: "This trial has already been submitted." },
        { status: 409 }
      );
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
        !Number.isFinite(Number(ev.arrivedAtMs)) ||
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
      if (
        (et !== "drag_start" && et !== "move" && et !== "commit") ||
        !Number.isFinite(val) ||
        val < 0 ||
        val > 1 ||
        !Number.isFinite(tMs) ||
        tMs < 0 ||
        !Number.isInteger(step) ||
        step < 0 ||
        step > nObserved
      ) {
        return NextResponse.json(
          { error: "Invalid sliderEvents entry" },
          { status: 400 }
        );
      }
      validatedSliderEvents.push({
        tMs: Math.round(tMs),
        eventType: et,
        value: Number(val.toFixed(4)),
        signalStep: step,
      });
    }

    const validatedRevisions: CommittedRevision[] = [];
    for (const rev of body.committedRevisions) {
      const val = Number(rev?.value);
      const tMs = Number(rev?.tMs);
      const step = Number(rev?.signalStep);
      if (
        !Number.isFinite(val) ||
        val < 0 ||
        val > 1 ||
        !Number.isFinite(tMs) ||
        tMs < 0 ||
        !Number.isInteger(step) ||
        step < 0 ||
        step > nObserved
      ) {
        return NextResponse.json(
          { error: "Invalid committedRevisions entry" },
          { status: 400 }
        );
      }
      validatedRevisions.push({
        tMs: Math.round(tMs),
        value: Number(val.toFixed(4)),
        signalStep: step,
      });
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

    await saveTrialRecord(record);

    return NextResponse.json({
      ok: true,
      trueState: planned.trueState,
      isCorrect,
      choiceNetPayoff,
      bayesianFinalB: record.bayesianFinalB,
    });
  } catch (err) {
    if (err instanceof DuplicateTrialError) {
      return NextResponse.json({ error: err.message }, { status: 409 });
    }
    console.error("Error in /api/trial/save:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Internal server error" },
      { status: 500 }
    );
  }
}

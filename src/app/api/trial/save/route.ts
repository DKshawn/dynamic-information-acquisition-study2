import { NextRequest, NextResponse } from "next/server";
import { EXPERIMENT_CONFIG } from "@/config/experiment";
import { computeBayesianPosteriorB } from "@/lib/bayesian";
import { getParticipantById, saveTrialRecord } from "@/lib/storage";
import { SavedTrialRecord, TrialSubmissionPayload } from "@/types/experiment";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as TrialSubmissionPayload;
    const participant = await getParticipantById(body.participantId);
    if (!participant) {
      return NextResponse.json({ error: "Participant not found" }, { status: 404 });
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

    const nObserved = body.signalsObserved.length;
    const isCorrect = body.chosenCard === planned.trueState;
    const choiceNetPayoff = Number(
      (
        EXPERIMENT_CONFIG.choiceTrialBudget +
        (isCorrect ? planned.stakeAmount : 0) -
        nObserved * planned.costPerSignal
      ).toFixed(2)
    );
    const bayesianFinalB = computeBayesianPosteriorB(
      planned.priorB,
      body.signalsObserved,
      planned.signalDiagnosticity
    );

    const record: SavedTrialRecord = {
      participantId: participant.id,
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
      costPerSignal: planned.costPerSignal,
      trueState: planned.trueState,
      signalsGenerated: planned.signals,
      signalsObservedCount: nObserved,
      signalsObserved: body.signalsObserved,
      sliderEvents: body.sliderEvents,
      committedRevisions: body.committedRevisions,
      finalReport: body.finalReport,
      stoppingTimeMs: Math.max(1, Math.round(body.stoppingTimeMs)),
      chosenCard: body.chosenCard,
      mismatchGuardCount: Number(body.mismatchGuardCount ?? 0),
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
    console.error("Error in /api/trial/save:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Internal server error" },
      { status: 500 }
    );
  }
}

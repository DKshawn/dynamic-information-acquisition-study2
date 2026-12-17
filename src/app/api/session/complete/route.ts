import { completionLink } from "@/lib/prolific";
import { validSchedule } from "@/lib/session";
import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { choicePayoff } from "@/lib/choice";
import { EXPERIMENT_CONFIG } from "@/config/experiment";
import { computeBsrScore, evaluateBsrStep, getReportAtTime, isBsrWin } from "@/lib/bayesian";
import {
  getParticipantById,
  getTrialsForParticipant,
  updateParticipantProgress,
} from "@/lib/storage";
import { PayoutSummary } from "@/types/experiment";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const participantId = String(body.participantId || "");
    if (!participantId) {
      return NextResponse.json({ error: "Missing participantId" }, { status: 400 });
    }

    const participant = await getParticipantById(participantId);
    if (!participant) {
      return NextResponse.json({ error: "Participant not found" }, { status: 404 });
    }

    // Idempotent: if already completed, return existing payoutSummary
    if (participant.payoutSummary) {
      return NextResponse.json({ payoutSummary: participant.payoutSummary, completionUrl: completionLink(participant) });
    }

    const allTrials = await getTrialsForParticipant(participantId);
    const mainTrials = allTrials.filter((t) => !t.isPractice);

    if (!validSchedule(participant, allTrials)) {
      return NextResponse.json(
        { error: "Quiz, practice and all assigned main trials must be complete." },
        { status: 400 }
      );
    }

    // 1. Randomly pick 1 main trial for Choice Bonus
    const choicePickPos = crypto.randomInt(0, mainTrials.length);
    const choiceTrial = mainTrials[choicePickPos];
    const choiceSignalCostTotal = choiceTrial.costPerSignal == null ? null : Number(
      (choiceTrial.signalsObservedCount * choiceTrial.costPerSignal).toFixed(2)
    );
    const choiceBonus = Number(Math.max(0, choiceTrial.choiceNetPayoff).toFixed(2));

    // 2. Belief bonus (decoupled from choice trial whenever >= 2 main trials exist)
    let selection: Partial<PayoutSummary> = {};
    let beliefTrialIndex: number | null = null;
    let beliefEvalTimeMs: number | null = null;
    let beliefReportAtEval: number | null = null;
    let beliefTrialTrueState = null;
    let bsrScore: number | null = null;
    let bsrRandomDraw: number | null = null;
    let beliefBonus: number = EXPERIMENT_CONFIG.noIncentiveFlatBonus;

    if (participant.beliefIncentiveArm === "incentivized") {
      const candidatePool = mainTrials.filter((_, idx) => idx !== choicePickPos);
      const beliefPick = candidatePool[crypto.randomInt(0, candidatePool.length)];
      beliefTrialIndex = beliefPick.trialIndex;
      beliefTrialTrueState = beliefPick.trueState;

      const target = participant.clientContext?.bsrTarget;
      if (target) {
        const result = evaluateBsrStep(beliefPick, target);
        selection = result;
        beliefReportAtEval = result.beliefReportAtEval;
      } else {
        // Preserve the terms shown to participants enrolled before geometric sampling.
        selection = { bsrMethod: "uniform_time" };
        beliefEvalTimeMs = crypto.randomInt(0, Math.max(1, beliefPick.stoppingTimeMs) + 1);
        beliefReportAtEval = getReportAtTime(
          beliefPick.priorB, beliefPick.committedRevisions, beliefEvalTimeMs
        );
      }
      bsrScore = Number(
        computeBsrScore(beliefReportAtEval, beliefPick.trueState).toFixed(4)
      );
      bsrRandomDraw = Number((crypto.randomInt(0, 10000) / 10000).toFixed(4));
      beliefBonus = isBsrWin(bsrRandomDraw, bsrScore)
        ? EXPERIMENT_CONFIG.beliefBonusAmount
        : 0;
    }

    const basePay = participant.clientContext?.basePay ?? EXPERIMENT_CONFIG.basePay;
    const totalPay = Number((basePay + choiceBonus + beliefBonus).toFixed(2));

    const payoutSummary: PayoutSummary = {
      basePay,
      choiceTrialIndex: choiceTrial.trialIndex,
      choiceTrialChosenCard: choiceTrial.chosenCard,
      choiceTrialTrueState: choiceTrial.trueState,
      choiceTrialCorrect: choiceTrial.isCorrect,
      choiceTrialSignalsCount: choiceTrial.signalsObservedCount,
      choiceTrialStake: choiceTrial.stakeAmount,
      choiceTrialSignalCostTotal: choiceSignalCostTotal,
      choiceTrialDiscountFactor: choiceTrial.discountFactor ?? null,
      choiceTrialPrizeAtStop: choiceTrial.discountFactor == null ? null
        : choicePayoff(choiceTrial, choiceTrial.signalsObservedCount, true),
      choiceBonus,
      beliefIncentiveArm: participant.beliefIncentiveArm,
      ...selection,
      beliefTrialIndex,
      beliefEvalTimeMs,
      beliefReportAtEval,
      beliefTrialTrueState,
      bsrScore,
      bsrRandomDraw,
      beliefBonus,
      totalPay,
    };

    const wonWrite = await updateParticipantProgress(participantId, {
      completedAt: new Date().toISOString(),
      payoutSummary,
    });

    const settled = wonWrite ? payoutSummary : (await getParticipantById(participantId))?.payoutSummary;
    if (!settled) return NextResponse.json({ error: "Retry settlement" }, { status: 409 });
    return NextResponse.json({ payoutSummary: settled, completionUrl: completionLink(participant) });
  } catch (err) {
    console.error("Error in /api/session/complete:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Internal server error" },
      { status: 500 }
    );
  }
}

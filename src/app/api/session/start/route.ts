import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { generateTrialPlan } from "@/lib/bayesian";
import { parseLang } from "@/lib/i18n";
import { signalBatch } from "@/lib/signal-stream";
import { createParticipant, isSupabaseConfigured } from "@/lib/storage";
import {
  BeliefIncentiveArm,
  ClientTrial,
  ExperimentLanguage,
  ParticipantRecord,
  PlatformSource,
  StakeArm,
} from "@/types/experiment";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const externalId = String(body.externalId || "").trim().slice(0, 128);
    if (!externalId) {
      return NextResponse.json(
        { error: "Participant ID is required." },
        { status: 400 }
      );
    }

    const platformRaw = String(body.platform || "direct");
    const platform: PlatformSource =
      platformRaw === "prolific" || platformRaw === "lab" ? platformRaw : "direct";
    const language: ExperimentLanguage = parseLang(body.language);

    const studyId = body.studyId ? String(body.studyId).slice(0, 128) : null;
    const sessionId = body.sessionId ? String(body.sessionId).slice(0, 128) : null;

    // Cross-randomize belief-elicitation incentive arm (50/50).
    // armOverride is only honored outside production so live participants cannot self-select arms.
    const requestedArm =
      process.env.NODE_ENV !== "production" ? body.armOverride : undefined;
    const beliefIncentiveArm: BeliefIncentiveArm =
      requestedArm === "incentivized" || requestedArm === "no_incentive"
        ? requestedArm
        : crypto.randomInt(0, 2) === 0
        ? "incentivized"
        : "no_incentive";

    const requestedStakes = process.env.NODE_ENV === "development" ? body.stakeOverride : undefined;
    const stakeArm: StakeArm = requestedStakes === "lower" || requestedStakes === "higher"
      ? requestedStakes : crypto.randomInt(0, 2) === 0 ? "lower" : "higher";

    const participantId = crypto.randomUUID();
    const prngSeed = `${participantId}-${crypto.randomBytes(6).toString("hex")}`;
    const trialSchedule = generateTrialPlan(prngSeed, stakeArm).map((trial) => ({
      ...trial, signals: signalBatch(prngSeed, trial, 0),
    }));

    const record: ParticipantRecord = {
      id: participantId,
      externalId,
      platform,
      language,
      studyId,
      sessionId,
      beliefIncentiveArm,
      stakeArm,
      prngSeed,
      trialSchedule,
      quizAttempts: 0,
      consentAcceptedAt: new Date().toISOString(),
      completedAt: null,
      payoutSummary: null,
      createdAt: new Date().toISOString(),
    };

    await createParticipant(record);

    // Strip server-only trueState before sending schedule to browser
    const clientTrials: ClientTrial[] = trialSchedule.map(
      ({ trueState: _omit, ...rest }) => rest
    );

    return NextResponse.json({
      participantId,
      beliefIncentiveArm,
      stakeArm,
      storageMode: isSupabaseConfigured() ? "supabase" : "local_preview",
      trials: clientTrials,
    });
  } catch (err) {
    console.error("Error in /api/session/start:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Internal server error" },
      { status: 500 }
    );
  }
}

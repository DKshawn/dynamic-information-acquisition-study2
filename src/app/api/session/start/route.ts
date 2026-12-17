import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { generateTrialPlan } from "@/lib/bayesian";
import { parseLang } from "@/lib/i18n";
import { isUuid } from "@/lib/trial-events";
import { signalBatch } from "@/lib/signal-stream";
import { studyVersion, visibleTrial } from "@/lib/session";
import { createParticipant, DuplicateParticipantError, getParticipantById, getTrialsForParticipant, isSupabaseConfigured } from "@/lib/storage";
import {
  BeliefIncentiveArm,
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

    // A retry from the same tab has the same unguessable id. An external ID alone
    // never grants access to another participant's answers or payout.
    const nonce = body.nonce || crypto.randomUUID();
    if (!isUuid(nonce)) {
      return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    }
    const digest = crypto.createHash("sha256").update(JSON.stringify([nonce, studyId, externalId]))
      .digest("hex");
    const participantId = [digest.slice(0,8), digest.slice(8,12), "4"+digest.slice(13,16),
      "a"+digest.slice(17,20), digest.slice(20,32)].join("-");
    async function view(person: ParticipantRecord) {
      const saved = await getTrialsForParticipant(person.id);
      const schedule = person.trialSchedule;
      const pending = schedule[saved.length];
      return NextResponse.json({
        participantId: person.id, beliefIncentiveArm: person.beliefIncentiveArm, stakeArm: person.stakeArm,
        language: person.language, storageMode: isSupabaseConfigured() ? "supabase" : "local_preview",
        practiceCount: schedule.filter(t => t.isPractice).length,
        mainCount: schedule.filter(t => !t.isPractice).length,
        quizPassed: !!person.quizPassedAt, responses: person.quizResponses ?? [],
        trial: visibleTrial(pending), payoutSummary: person.payoutSummary,
      }, { headers: { "Cache-Control": "no-store" } });
    }
    const existing = await getParticipantById(participantId);
    if (existing) return view(existing);
    const size = (n: unknown) => typeof n === "number" && Number.isInteger(n) && n > 0 && n < 100000 ? n : 0;
    const languages = Array.isArray(body.languages)
      ? body.languages.filter((v: unknown) => v === "en" || v === "zh" || v === "ja").slice(-100) : [];
    const context = { width: size(body.width), height: size(body.height), languages };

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
      studyVersion, clientContext: context, quizResponses: [],
      quizAttempts: 0,
      consentAcceptedAt: new Date().toISOString(),
      completedAt: null,
      payoutSummary: null,
      createdAt: new Date().toISOString(),
    };

    try {
      await createParticipant(record);
    } catch (err) {
      if (!(err instanceof DuplicateParticipantError)) throw err;
      const same = await getParticipantById(participantId);
      if (same) return view(same);
      return NextResponse.json({ error: "Already registered" }, { status: 409 });
    }
    return view(record);
  } catch (err) {
    console.error("Error in /api/session/start:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Internal server error" },
      { status: 500 }
    );
  }
}

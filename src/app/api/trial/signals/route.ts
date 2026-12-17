import { NextRequest, NextResponse } from "next/server";
import { signalBatch } from "@/lib/signal-stream";
import { EXPERIMENT_CONFIG } from "@/config/experiment";
import { getParticipantById, getTrialForParticipant } from "@/lib/storage";
import { isUuid } from "@/lib/trial-events";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  if (!body || !isUuid(body.participantId) || typeof body.isPractice !== "boolean" ||
      !Number.isInteger(body.trialIndex) || !Number.isSafeInteger(body.offset) ||
      body.offset < 0 || body.offset > 2_147_483_647) {
    return NextResponse.json({ error: "Invalid signal request" }, { status: 400 });
  }
  const person = await getParticipantById(body.participantId);
  const trial = person?.trialSchedule.find(t =>
    t.isPractice === body.isPractice && t.trialIndex === body.trialIndex
  );
  if (!person || person.completedAt || !trial || trial.discountFactor == null) {
    return NextResponse.json({ error: "No active signal stream" }, { status: 404 });
  }
  const previous = person.trialSchedule[person.trialSchedule.indexOf(trial) - 1];
  if (!person.quizPassedAt || body.offset % EXPERIMENT_CONFIG.signalBatchSize ||
    (previous && !await getTrialForParticipant(person.id, previous.isPractice, previous.trialIndex)) ||
    await getTrialForParticipant(person.id, trial.isPractice, trial.trialIndex)) {
    return NextResponse.json({ error: "Inactive round" }, { status: 409 });
  }
  return NextResponse.json({
    offset: body.offset,
    signals: signalBatch(person.prngSeed, trial, body.offset),
  }, { headers: { "Cache-Control": "no-store" } });
}

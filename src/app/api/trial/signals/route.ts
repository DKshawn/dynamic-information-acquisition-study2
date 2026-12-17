import { NextRequest, NextResponse } from "next/server";
import { signalBatch } from "@/lib/signal-stream";
import { getParticipantById } from "@/lib/storage";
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
  return NextResponse.json({
    offset: body.offset,
    signals: signalBatch(person.prngSeed, trial, body.offset),
  }, { headers: { "Cache-Control": "no-store" } });
}

import { NextRequest, NextResponse } from "next/server";
import { getParticipantById, saveTrialEvents } from "@/lib/storage";
import { signalAt } from "@/lib/signal-stream";
import { isUuid, TRIAL_EVENT_BATCH_SIZE } from "@/lib/trial-events";
import { TRIAL_EVENT_TYPES, type TrialEvent } from "@/types/experiment";

function isNonnegativeSqlInteger(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isInteger(value) &&
    value >= 0 &&
    value <= 2_147_483_647
  );
}

function readEvent(value: unknown): TrialEvent | null {
  if (!value || typeof value !== "object") return null;
  const { eventType, sequence, elapsedTimeMs, activeTimeMs, signalStep, card, pagePersisted,
    viewportWidth, viewportHeight, signal, reportB, bufferThrough } =
    value as Partial<TrialEvent>;
  if (
    !eventType || !TRIAL_EVENT_TYPES.includes(eventType) ||
    !isNonnegativeSqlInteger(sequence) || sequence < 1 ||
    !isNonnegativeSqlInteger(elapsedTimeMs) ||
    !isNonnegativeSqlInteger(activeTimeMs) || activeTimeMs > elapsedTimeMs ||
    !isNonnegativeSqlInteger(signalStep) ||
    (viewportWidth !== undefined && !isNonnegativeSqlInteger(viewportWidth)) ||
    (viewportHeight !== undefined && !isNonnegativeSqlInteger(viewportHeight)) ||
    ((eventType === "buffer_ready") !== (bufferThrough !== undefined)) ||
    (bufferThrough !== undefined && !isNonnegativeSqlInteger(bufferThrough)) ||
    ((eventType === "report_click") !== (reportB !== undefined)) ||
    (reportB !== undefined && (typeof reportB !== "number" || reportB < 0 || reportB > 1 ||
      Number(reportB.toFixed(2)) !== reportB)) ||
    ((eventType === "signal_shown") !== (signal !== undefined)) ||
    (signal !== undefined && (signalStep === 0 || (signal !== "A" && signal !== "B"))) ||
    (card !== undefined && card !== "A" && card !== "B") ||
    (pagePersisted !== undefined && typeof pagePersisted !== "boolean")
  ) {
    return null;
  }
  if ((sequence === 1) !== (eventType === "trial_start")) return null;
  if (eventType === "trial_start" && (elapsedTimeMs !== 0 || signalStep !== 0)) {
    return null;
  }
  return { eventType, sequence, elapsedTimeMs, activeTimeMs, signalStep, card, pagePersisted,
    viewportWidth, viewportHeight, signal, reportB, bufferThrough };
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  if (
    !body ||
    !isUuid(body.participantId) ||
    !isUuid(body.attemptId) ||
    typeof body.isPractice !== "boolean" ||
    !Number.isInteger(body.trialIndex) ||
    !Array.isArray(body.events) ||
    body.events.length < 1 || body.events.length > TRIAL_EVENT_BATCH_SIZE
  ) {
    return NextResponse.json({ error: "Invalid trial event batch" }, { status: 400 });
  }

  try {
    const participant = await getParticipantById(body.participantId.toLowerCase());
    const trial = participant?.trialSchedule.find(
      (planned) => planned.trialIndex === body.trialIndex && planned.isPractice === body.isPractice
    );
    if (!participant || !trial) {
      return NextResponse.json({ error: "Planned trial not found" }, { status: 404 });
    }

    const events: TrialEvent[] = [];
    for (const value of body.events) {
      const event = readEvent(value);
      if (!event || (event.signal && event.signal !== signalAt(participant.prngSeed, trial, event.signalStep)) ||
          (trial.discountFactor == null && event.signalStep > trial.signals.length)) {
        return NextResponse.json({ error: "Invalid trial event" }, { status: 400 });
      }
      events.push(event);
    }

    await saveTrialEvents({
      participantId: participant.id,
      trialIndex: trial.trialIndex,
      isPractice: trial.isPractice,
      attemptId: body.attemptId.toLowerCase(),
      events,
    });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Error saving trial events:", error);
    return NextResponse.json({ error: "Could not save trial events" }, { status: 500 });
  }
}

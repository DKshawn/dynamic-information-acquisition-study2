import { NextRequest, NextResponse } from "next/server";
import { getParticipantById, updateParticipantProgress } from "@/lib/storage";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const participantId =
      typeof body.participantId === "string" ? body.participantId.trim() : "";
    const quizAttempts = Number(body.quizAttempts);

    if (
      !participantId ||
      !Number.isInteger(quizAttempts) ||
      quizAttempts < 1 ||
      quizAttempts > 100
    ) {
      return NextResponse.json(
        { error: "Invalid participantId or quizAttempts" },
        { status: 400 }
      );
    }

    const participant = await getParticipantById(participantId);
    if (!participant) {
      return NextResponse.json({ error: "Participant not found" }, { status: 404 });
    }
    if (participant.completedAt) {
      return NextResponse.json(
        { error: "Session already completed" },
        { status: 409 }
      );
    }

    await updateParticipantProgress(participantId, { quizAttempts });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Error in /api/session/quiz:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Internal server error" },
      { status: 500 }
    );
  }
}

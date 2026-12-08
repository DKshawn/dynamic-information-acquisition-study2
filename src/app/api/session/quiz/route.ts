import { NextRequest, NextResponse } from "next/server";
import { getParticipantById, updateParticipantProgress } from "@/lib/storage";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const participantId = String(body.participantId || "");
    const quizAttempts = Number(body.quizAttempts || 0);

    if (!participantId) {
      return NextResponse.json({ error: "Missing participantId" }, { status: 400 });
    }

    const participant = await getParticipantById(participantId);
    if (!participant) {
      return NextResponse.json({ error: "Participant not found" }, { status: 404 });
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

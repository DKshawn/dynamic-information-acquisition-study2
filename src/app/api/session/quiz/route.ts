import { NextRequest, NextResponse } from "next/server";
import { getParticipantById, updateParticipantProgress } from "@/lib/storage";
import { fixedQuizOrder, quizKey, quizStop } from "@/lib/session";
import { isUuid } from "@/lib/trial-events";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  if (!body || !isUuid(body.participantId) || typeof body.question !== "string" ||
    !Number.isInteger(body.answer) || body.answer < 0 || body.answer > 2 ||
    !Number.isInteger(body.sequence) || body.sequence < 1) {
    return NextResponse.json({ error: "Invalid answer" }, { status: 400 });
  }
  const { participantId, question, answer: displayPosition, sequence } = body;
  const p = await getParticipantById(participantId);
  if (!p) return NextResponse.json({}, { status: 404 });
  const responses = p.quizResponses ?? [];
  const key: Record<string, number> = quizKey;
  const last = new Map(responses.map(r => [r.question, r.correct]));
  const firstOpen = Object.keys(key).findIndex(k => !last.get(k));
  const position = Object.keys(key).indexOf(question);
  if (position < 0) return NextResponse.json({}, { status: 400 });
  const optionOrder = (p.clientContext?.quizOrder ?? fixedQuizOrder)[question];
  const answer = optionOrder[displayPosition];
  const correctPosition = optionOrder.indexOf(key[question]);
  const prolific = p.platform === "prolific";
  const stopped = !!quizStop(p.platform, responses);
  if (!stopped && (!prolific || position === firstOpen) && !p.completedAt && !p.quizPassedAt && sequence === responses.length + 1 && position <= firstOpen) {
    const correct = key[question] === answer;
    const now = new Date().toISOString();
    const quizResponses = [...responses, { question, answer, optionOrder, displayPosition, correctPosition, correct, receivedAt: now }];
    last.set(question, correct);
    const passed = Object.keys(key).every(k => last.get(k));
    const saved = await updateParticipantProgress(participantId, {
      quizResponses, quizPassedAt: passed ? now : null,
      quizAttempts: quizResponses.filter(r => !r.correct).length + 1,
    });
    if (saved) return NextResponse.json({ correct, passed, stopped: !!quizStop(p.platform, quizResponses) });
  }
  const current = await getParticipantById(participantId);
  const prior = current?.quizResponses?.[sequence - 1];
  if (prior && prior.question === question && prior.answer === answer) {
    return NextResponse.json({ correct: prior.correct, passed: !!current?.quizPassedAt, stopped: !!quizStop(p.platform, current?.quizResponses) });
  }
  return NextResponse.json({ error: "Reload to restore quiz" }, { status: 409 });
}

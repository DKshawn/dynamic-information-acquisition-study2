"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import { EXPERIMENT_CONFIG } from "@/config/experiment";
import { Lang, TRANSLATIONS } from "@/lib/i18n";
import type { BeliefIncentiveArm, ClientTrial, ObservedSignalEvent, StakeArm, SupplyMode } from "@/types/experiment";
import { RoundGuide } from "./InstructionDemos";
import { studyCopy } from "@/lib/study-copy";
import type { QuizResponse } from "@/types/experiment";
import TrialRunner, { type QuizSnapshot } from "./TrialRunner";

interface InstructionWalkthroughProps {
  lang: Lang;
  beliefIncentiveArm: BeliefIncentiveArm;
  stakeArm: StakeArm;
  initial?: QuizResponse[];
  onAnswer: (question: string, answer: number, sequence: number) => Promise<boolean | undefined>;
  onComplete: () => void;
}

type Answers = Record<string, number>;
type QuizId = "tilt" | "q1" | "q2" | "q3" | "q4" | "q5_inc" | "q5_noinc";

function makeQuizSignals(seq: ("A" | "B")[]): ObservedSignalEvent[] {
  return seq.map((signal, idx) => ({
    step: idx + 1,
    signal,
    arrivedAtMs: (idx + 1) * 1000,
  }));
}

function QuestionScreenPreview({
  id,
  lang,
  beliefIncentiveArm,
  stakeArm,
}: {
  id: QuizId;
  lang: Lang;
  beliefIncentiveArm: BeliefIncentiveArm;
  stakeArm: StakeArm;
}) {
  const stakeAmount = EXPERIMENT_CONFIG.stakeMenus[stakeArm].high;
  const supplyMode: SupplyMode = id === "q3" ? "slow" : "fast";
  const trial: ClientTrial = {
    trialIndex: 1,
    isPractice: false,
    conditionId: "quiz",
    repSet: 1,
    priorStrength: id === "q2" ? 0.8 : 0.5,
    priorB: id === "q2" ? 0.8 : 0.5,
    favoredCard: id === "q2" ? "B" : "none",
    supplyMode,
    refreshIntervalMs: EXPERIMENT_CONFIG.supplyModes[supplyMode].refreshIntervalMs,
    signalDiagnosticity: EXPERIMENT_CONFIG.signalDiagnosticity,
    stakeArm,
    stakeLevel: "high",
    stakeAmount,
    discountFactor: EXPERIMENT_CONFIG.discountFactor,
    costPerSignal: null,
    signals: [],
  };

  const snapshot: QuizSnapshot =
    id === "q1"
      ? {
          signals: makeQuizSignals(["B", "A", "B", "B", "A"]),
          sliderPercent: 50,
          remainingSec: "0.6",
          progressPct: 40,
        }
      : id === "q2"
        ? {
            signals: [],
            sliderPercent: 80,
            remainingSec: "0.8",
            progressPct: 20,
          }
        : id === "q3"
          ? {
              signals: makeQuizSignals(["A", "B"]),
              sliderPercent: 50,
              remainingSec: "3.2",
              progressPct: 20,
            }
          : id === "q4"
            ? {
                signals: makeQuizSignals(["A"]),
                sliderPercent: 50,
                remainingSec: "0.7",
                progressPct: 30,
              }
            : {
                signals: makeQuizSignals(["B", "B"]),
                sliderPercent: 70,
                remainingSec: "0.6",
                progressPct: 40,
              };

  return (
    <div inert className="quiz-stage mt-4">
      <TrialRunner
        key={id}
        lang={lang}
        beliefIncentiveArm={beliefIncentiveArm}
        trial={trial}
        totalInBlock={24}
        onTrialFinished={() => {}}
        snapshot={snapshot}
      />
    </div>
  );
}

const primary = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-indigo-700 px-5 text-sm font-bold text-white shadow-xs hover:bg-indigo-800 disabled:opacity-60";

export default function InstructionWalkthrough({
  lang, beliefIncentiveArm, stakeArm, initial = [], onAnswer, onComplete,
}: InstructionWalkthroughProps) {
  const t = TRANSLATIONS[lang].instructions;
  const incentivized = beliefIncentiveArm === "incentivized";
  const copy = studyCopy[lang];
  const heading = useRef<HTMLHeadingElement>(null);
  const questions: { id: QuizId; item: { q: string; opts: string[]; explanation: string }; correct: number }[] = [
    { id: "q1", item: t.questions.q1, correct: 1 },
    { id: "tilt", item: copy.tilt, correct: 0 },
    { id: "q2", item: t.questions.q2, correct: 2 },
    { id: "q3", item: t.questions.q3, correct: 0 },
    { id: "q4", item: t.questions.q4, correct: 1 },
    incentivized
      ? { id: "q5_inc", item: copy.bonus, correct: 1 }
      : { id: "q5_noinc", item: t.questions.q5_noinc, correct: 0 },
  ];
  const restored = Object.fromEntries(initial.map(r => [r.question, r.answer]));
  const [step, setStep] = useState(initial.length ? 3 : 0);
  const [quizIndex, setQuizIndex] = useState(Math.max(0, questions.findIndex(q => restored[q.id] !== q.correct)));
  const [answers, setAnswers] = useState<Answers>(restored);
  const [checked, setChecked] = useState<Answers>(restored);
  const [sequence, setSequence] = useState(initial.length + 1);
  const [submitting, setSubmitting] = useState(false);
  const [failed, setFailed] = useState(false);
  const currentQ = questions[quizIndex];
  const missingCurrent = answers[currentQ.id] === undefined;
  const wrongCurrent =
    !missingCurrent &&
    checked !== null &&
    checked[currentQ.id] === answers[currentQ.id] &&
    answers[currentQ.id] !== currentQ.correct;
  const missingFlagged = missingCurrent && checked?.[currentQ.id] === -1;

  useEffect(() => {
    if (step < 2) return;
    if (step === 3) heading.current?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, [step, quizIndex]);

  async function checkAnswers() {
    if (submitting) return;
    const { id, correct } = currentQ;
    const selected = answers[id];
    if (selected === undefined) {
      setChecked({ ...(checked ?? {}), [id]: -1 });
      return;
    }
    setSubmitting(true);
    try {
      const passed = await onAnswer(id, selected, sequence);
      setFailed(false);
      setSequence(n => n + 1);
      setChecked({ ...checked, [id]: selected });
      if (selected !== correct) return;
      if (passed || (passed === undefined && quizIndex === questions.length - 1)) {
        onComplete();
      } else {
        setQuizIndex(i => Math.min(i + 1, questions.length - 1));
      }
    } catch {
      setFailed(true);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <div className={step < 3 ? "guide-shell [&_button:enabled]:cursor-pointer" : "mx-auto max-w-[1104px] rounded-2xl border border-slate-200 bg-white shadow-sm [&_button:enabled]:cursor-pointer"}>
        <ol className="grid grid-cols-4 gap-2 border-b border-slate-100 px-3 py-3 sm:gap-3 sm:px-6">
          {t.steps.map((label, i) => (
            <li key={i} aria-current={step === i ? "step" : undefined}
              className={`flex flex-col items-center gap-1.5 text-center text-xs font-semibold sm:flex-row sm:gap-2 sm:text-sm md:text-base ${step === i ? "text-indigo-800" : "text-slate-500"}`}>
              <span className={`grid size-7 shrink-0 place-items-center rounded-full text-sm font-bold ${
                step === i ? "bg-indigo-700 text-white" : step > i ? "bg-indigo-50 text-indigo-800" : "bg-slate-100"
              }`}>
                {step > i ? <Check size={15} aria-hidden="true" /> : i + 1}
              </span>
              {label}
              {i < 3 && <span aria-hidden="true" className="ml-2 hidden h-px flex-1 bg-slate-200 sm:block" />}
            </li>
          ))}
        </ol>

        {step < 3 ? (
          <RoundGuide lang={lang} stakeArm={stakeArm} beliefIncentiveArm={beliefIncentiveArm}
            stage={step === 0 ? "intro" : step === 1 ? "tour" : "demo"} onStep={setStep} />
        ) : (
          <>
            <div className="px-4 py-3.5 sm:px-6">
              <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h2 ref={heading} tabIndex={-1} className="text-xl font-bold tracking-tight outline-none sm:text-2xl">
                    {t.quizHeading}
                  </h2>
                  <span className="rounded-full bg-indigo-100 px-3 py-0.5 text-sm font-bold tabular-nums text-indigo-900">
                    {quizIndex + 1} / {questions.length}
                  </span>
                  <span className="text-sm text-slate-600">{t.quizHelp}</span>
                </div>
                <div className="flex items-center gap-1.5" aria-hidden="true">
                  {questions.map((q, idx) => (
                    <span
                      key={q.id}
                      className={`h-2 rounded-full transition-all ${
                        idx === quizIndex
                          ? "w-7 bg-indigo-700"
                          : idx < quizIndex
                            ? "w-4 bg-emerald-500"
                            : "w-4 bg-slate-200"
                      }`}
                    />
                  ))}
                </div>
              </div>

              {(() => {
                const { id, item } = currentQ;
                const review = wrongCurrent || missingFlagged;
                return (
                  <fieldset id={id} tabIndex={-1} disabled={submitting || failed}
                    aria-describedby={wrongCurrent ? `${id}-help` : undefined}
                    className="min-w-0 outline-none">
                    <legend className="mb-2.5 text-base font-bold leading-6 text-slate-900 sm:text-lg">
                      <span className="mr-2 text-indigo-700">{quizIndex + 1}.</span>{item.q}
                    </legend>
                    {(id === "q1" || id === "tilt") && (
                      <div className="mb-3 flex items-center gap-2 rounded-lg bg-slate-50 p-2">
                        <span className="mr-1 text-sm font-semibold">{TRANSLATIONS[lang].trial.signalsTitle}</span>
                        {(id === "q1" ? ["B","A","B","B","A"] : ["A"]).map((letter,i) =>
                          <span key={i} className={`grid size-8 place-items-center rounded-full text-base font-bold text-white ${letter === "A" ? "bg-blue-700" : "bg-red-700"}`}>{letter}</span>)}
                      </div>
                    )}
                    <div className="grid gap-2.5 sm:grid-cols-3">
                      {item.opts.map((opt, index) => (
                        <label key={index} className={`flex min-h-11 cursor-pointer items-center gap-2.5 rounded-lg border px-3.5 py-2 text-[15px] leading-5 ${
                          review && answers[id] === index
                            ? "border-amber-400 bg-amber-50"
                            : missingFlagged
                              ? "border-amber-300 bg-amber-50/60"
                              : answers[id] === index
                                ? "border-indigo-500 bg-indigo-50 text-indigo-950"
                                : "border-slate-200 text-slate-700 hover:bg-slate-50"
                        }`}>
                          <input type="radio" name={id} value={index} checked={answers[id] === index}
                            onChange={() => setAnswers({ ...answers, [id]: index })}
                            className="size-4 shrink-0 accent-indigo-700" />
                          {opt}
                        </label>
                      ))}
                    </div>
                    {wrongCurrent && (
                      <p id={`${id}-help`} className="mt-2.5 rounded-lg bg-amber-50 px-3 py-2 text-[15px] leading-relaxed text-amber-950">
                        {item.explanation}
                      </p>
                    )}
                    {failed && <p className="mt-3 text-red-800" role="alert">{copy.offline}</p>}
                    {review && (
                      <p role="alert" className="mt-2 text-sm font-semibold text-amber-900">
                        {missingFlagged ? t.quizMissingError : t.quizWrongError}
                      </p>
                    )}
                  </fieldset>
                );
              })()}
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-slate-100 px-4 py-2.5 sm:px-6">
              <button
                type="button"
                disabled={submitting || failed}
                onClick={() => (quizIndex > 0 ? setQuizIndex((idx) => idx - 1) : setStep(step - 1))}
                className="inline-flex min-h-10 items-center gap-2 rounded-xl px-3 text-base font-semibold text-slate-600 hover:bg-slate-50"
              >
                <ArrowLeft size={18} />{t.back}
              </button>
              <button type="button" key="submit" onClick={checkAnswers} disabled={submitting} className={primary}>
                {failed ? copy.retry : quizIndex < questions.length - 1
                  ? t.next
                  : submitting
                    ? t.startingPracticeBtn
                    : t.submitQuizBtn}
                <ArrowRight size={16} />
              </button>
            </div>
          </>
        )}
      </div>
      {step === 3 && currentQ.id !== "tilt" && (
        <section key={currentQ.id} className="mx-auto mt-3 max-w-[1104px]">
          <h2 className="text-sm font-semibold text-slate-700">{copy.example}</h2>
          <QuestionScreenPreview
            id={currentQ.id}
            lang={lang}
            beliefIncentiveArm={beliefIncentiveArm}
            stakeArm={stakeArm}
          />
        </section>
      )}
    </>
  );
}

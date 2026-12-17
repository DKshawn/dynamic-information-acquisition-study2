"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check, Eye } from "lucide-react";
import { EXPERIMENT_CONFIG, MAIN_ROUNDS } from "@/config/experiment";
import { Lang, TRANSLATIONS } from "@/lib/i18n";
import type { BeliefIncentiveArm, ClientTrial, StakeArm } from "@/types/experiment";
import { RoundGuide } from "./InstructionDemos";
import { quizKey } from "@/lib/session";
import { pilotCopy } from "@/lib/pilot-copy";
import { studyCopy } from "@/lib/study-copy";
import type { QuizOrder, QuizResponse } from "@/types/experiment";
import TrialRunner, { type QuizSnapshot } from "./TrialRunner";

interface InstructionWalkthroughProps {
  lang: Lang;
  beliefIncentiveArm: BeliefIncentiveArm;
  stakeArm: StakeArm;
  quizOrder: QuizOrder;
  initial?: QuizResponse[];
  prolific: boolean;
  previewQuiz?: boolean;
  previewBonus?: boolean;
  legacyBsr?: boolean;
  onStop: () => void;
  onAnswer: (question: string, answer: number, sequence: number) => Promise<boolean | undefined>;
  onComplete: () => void;
}

type Answers = Record<string, number>;
type QuizId = keyof typeof quizKey;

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
  const trial: ClientTrial = {
    trialIndex: 1,
    isPractice: false,
    conditionId: "quiz",
    repSet: 1,
    priorStrength: id === "q2" ? 0.8 : 0.5,
    priorB: id === "q2" ? 0.8 : 0.5,
    favoredCard: id === "q2" ? "B" : "none",
    supplyMode: "fast",
    refreshIntervalMs: EXPERIMENT_CONFIG.supplyModes.fast.refreshIntervalMs,
    signalDiagnosticity: EXPERIMENT_CONFIG.signalDiagnosticity,
    stakeArm,
    stakeLevel: "high",
    stakeAmount,
    discountFactor: EXPERIMENT_CONFIG.discountFactor,
    costPerSignal: null,
    signals: [],
  };

  // Keep the bar at its starting position.
  const snapshot: QuizSnapshot = {
    signals: [],
    sliderPercent: Math.round(trial.priorB * 100),
  };

  return (
    <div inert className="quiz-stage pointer-events-none px-3 pb-3">
      <TrialRunner
        key={id}
        lang={lang}
        beliefIncentiveArm={beliefIncentiveArm}
        trial={trial}
        totalInBlock={MAIN_ROUNDS}
        onTrialFinished={() => {}}
        snapshot={snapshot}
      />
    </div>
  );
}

const primary = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-indigo-700 px-5 text-sm font-bold text-white shadow-xs hover:bg-indigo-800 disabled:opacity-60";

export default function InstructionWalkthrough({
  lang, beliefIncentiveArm, stakeArm, quizOrder, initial = [], onAnswer, onComplete, prolific, onStop, previewQuiz, previewBonus, legacyBsr,
}: InstructionWalkthroughProps) {
  const t = TRANSLATIONS[lang].instructions;
  const copy = studyCopy[lang];
  const heading = useRef<HTMLHeadingElement>(null);
  const questions = (Object.keys(quizKey) as QuizId[]).map(id => ({
    id, item: t.questions[id], correct: quizOrder[id].indexOf(quizKey[id]),
  }));
  const restored = Object.fromEntries(initial.map(r => [r.question, r.displayPosition ?? r.answer]));
  const [step, setStep] = useState(initial.length || previewQuiz ? 3 : previewBonus ? 1 : 0);
  const [quizIndex, setQuizIndex] = useState(Math.max(0, questions.findIndex(q => restored[q.id] !== q.correct)));
  const [answers, setAnswers] = useState<Answers>(restored);
  const [checked, setChecked] = useState<Answers>(restored);
  const [sequence, setSequence] = useState(initial.length + 1);
  const [submitting, setSubmitting] = useState(false);
  const [failed, setFailed] = useState(false);
  const currentQ = questions[quizIndex];
  const pilot = pilotCopy[lang];
  const [missed, setMissed] = useState(() => new Set(initial.filter(r => !r.correct).map(r => r.question)));
  const secondTry = prolific && missed.has(currentQ.id);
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
    if (secondTry && checked[id] === selected) return;
    setSubmitting(true);
    try {
      const passed = await onAnswer(id, selected, sequence);
      setFailed(false);
      setSequence(n => n + 1);
      setChecked({ ...checked, [id]: selected });
      if (selected !== correct) {
        if (secondTry) onStop();
        else if (prolific) setMissed(prev => new Set(prev).add(id));
        return;
      }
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
          <RoundGuide legacyBsr={legacyBsr} previewBonus={previewBonus} lang={lang} stakeArm={stakeArm} beliefIncentiveArm={beliefIncentiveArm}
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
                  <span className="text-sm text-slate-600">{prolific ? pilot.limit : t.quizHelp}</span>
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

              <details className="mb-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-sm leading-6 text-slate-700">
                <summary className="cursor-pointer font-semibold text-indigo-800">{pilot.review}</summary>
                <ul className="mt-1 list-disc space-y-1 pl-5">{pilot.rules.map(rule => <li key={rule}>{rule}</li>)}</ul>
              </details>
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
                    <div className="grid gap-2.5 sm:grid-cols-3">
                      {quizOrder[id].map((optionId, index) => (
                        <label key={index} className={`flex min-h-11 cursor-pointer items-center gap-2.5 rounded-lg border px-3.5 py-2 text-[15px] leading-5 ${
                          review && answers[id] === index
                            ? "border-amber-400 bg-amber-50"
                            : missingFlagged
                              ? "border-amber-300 bg-amber-50/60"
                              : answers[id] === index
                                ? "border-indigo-500 bg-indigo-50 text-indigo-950"
                                : "border-slate-200 text-slate-700 hover:bg-slate-50"
                        }`}>
                          <input type="radio" disabled={secondTry && checked[id] === index} name={id} value={index} checked={answers[id] === index}
                            onChange={() => setAnswers({ ...answers, [id]: index })}
                            className="size-4 shrink-0 accent-indigo-700" />
                          {item.opts[optionId]}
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
                        {missingFlagged ? t.quizMissingError : secondTry ? pilot.retry : t.quizWrongError}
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
                onClick={() => (!prolific && quizIndex > 0 ? setQuizIndex((idx) => idx - 1) : setStep(step - 1))}
                className="inline-flex min-h-10 items-center gap-2 rounded-xl px-3 text-base font-semibold text-slate-600 hover:bg-slate-50"
              >
                <ArrowLeft size={18} />{t.back}
              </button>
              <button type="button" key="submit" onClick={checkAnswers} disabled={submitting || (secondTry && wrongCurrent)} className={primary}>
                {failed ? copy.retry : quizIndex < questions.length - 1
                  ? t.next
                  : submitting
                    ? t.checkingAnswersBtn
                    : t.submitQuizBtn}
                <ArrowRight size={16} />
              </button>
            </div>
          </>
        )}
      </div>
      {step === 3 && (
        <section key={currentQ.id} aria-labelledby="quiz-example"
          className="mx-auto mt-6 max-w-[1104px] rounded-2xl border-2 border-dashed border-slate-300 bg-slate-100">
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 px-3 py-3 text-center">
            <h2 id="quiz-example" className="inline-flex items-center gap-2 text-base font-bold text-slate-800">
              <Eye size={19} aria-hidden="true" />{copy.example}
            </h2>
            <p className="text-base font-medium text-slate-700">{copy.exampleHint}</p>
          </div>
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

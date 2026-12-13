"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import { EXPERIMENT_CONFIG } from "@/config/experiment";
import { formatMoney, Lang, TRANSLATIONS } from "@/lib/i18n";
import type { BeliefIncentiveArm } from "@/types/experiment";
import { PayGuide, RoundGuide } from "./InstructionDemos";

interface InstructionWalkthroughProps {
  lang: Lang;
  beliefIncentiveArm: BeliefIncentiveArm;
  practiceCount: number;
  mainCount: number;
  onComplete?: (quizAttempts: number) => Promise<void>;
}

type Answers = Record<string, number>;
const primary = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-indigo-700 px-5 text-sm font-bold text-white shadow-xs hover:bg-indigo-800 disabled:opacity-60";

export default function InstructionWalkthrough({
  lang, beliefIncentiveArm, practiceCount, mainCount, onComplete,
}: InstructionWalkthroughProps) {
  const t = TRANSLATIONS[lang].instructions;
  const incentivized = beliefIncentiveArm === "incentivized";
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Answers>({});
  const [checked, setChecked] = useState<Answers | null>(null);
  const [attempts, setAttempts] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const questions = [
    { id: "q1", item: t.questions.q1, correct: 1 },
    { id: "q2", item: t.questions.q2, correct: 2 },
    { id: "q3", item: t.questions.q3, correct: 0 },
    { id: "q4", item: t.questions.q4, correct: 1 },
    incentivized
      ? { id: "q5_inc", item: t.questions.q5_inc, correct: 2 }
      : { id: "q5_noinc", item: t.questions.q5_noinc, correct: 0 },
  ];
  const missing = questions.some(({ id }) => answers[id] === undefined);
  // Only show feedback for an answer that has actually been checked.
  const flagged = (id: string, correct: number) =>
    checked !== null && checked[id] === answers[id] && answers[id] !== correct;
  const needsReview = questions.some(({ id, correct }) => flagged(id, correct));

  useEffect(() => {
    if (step < 2) return;
    heading.current?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, [step]);

  async function checkAnswers() {
    if (submitting) return;
    const error = questions.find(({ id, correct }) =>
      missing ? answers[id] === undefined : answers[id] !== correct
    );
    // Incomplete forms do not count as attempts or reveal the answer key.
    if (missing) {
      setChecked({});
    } else {
      setChecked(answers);
      setAttempts(attempts + 1);
    }
    if (error) {
      const field = document.getElementById(error.id);
      field?.focus({ preventScroll: true });
      field?.scrollIntoView({ block: "center" });
      return;
    }
    if (!onComplete) return;
    setSubmitting(true);
    try {
      await onComplete(attempts + 1);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className={step < 2 ? "guide-shell" : "mx-auto max-w-4xl rounded-2xl border border-slate-200 bg-white shadow-sm [&_button:enabled]:cursor-pointer"}>
      <ol className="grid grid-cols-4 gap-2 border-b border-slate-100 px-3 py-2.5 sm:gap-4 sm:px-6">
        {t.steps.map((label, i) => (
          <li key={i} aria-current={step === i ? "step" : undefined}
            className={`flex flex-col items-center gap-1.5 text-center text-xs font-semibold sm:flex-row sm:gap-2 sm:text-sm ${step === i ? "text-indigo-800" : "text-slate-500"}`}>
            <span className={`grid size-6 shrink-0 place-items-center rounded-full text-xs font-bold ${
              step === i ? "bg-indigo-700 text-white" : step > i ? "bg-indigo-50 text-indigo-800" : "bg-slate-100"
            }`}>
              {step > i ? <Check size={14} aria-hidden="true" /> : i + 1}
            </span>
            {label}
            {i < 3 && <span aria-hidden="true" className="ml-2 hidden h-px flex-1 bg-slate-200 sm:block" />}
          </li>
        ))}
      </ol>

      {step < 2 ? (
        <RoundGuide lang={lang} beliefIncentiveArm={beliefIncentiveArm}
          rounds={t.rounds(practiceCount, mainCount)} guided={step === 0} onStep={setStep} />
      ) : (
        <>
          <div className="px-4 py-3 sm:px-6">
            <div className={step === 3 ? "mb-2" : "mb-3"}>
              <h2 ref={heading} tabIndex={-1} className="text-xl font-bold tracking-tight outline-none sm:text-2xl">
                {step === 2 ? t.payHeading : t.quizHeading}
              </h2>
              <p className="mt-1 text-sm leading-relaxed text-slate-600">
                {step === 2 ? t.base(formatMoney(EXPERIMENT_CONFIG.basePay, lang)) : t.quizHelp}
              </p>
            </div>
            {step === 2 && <PayGuide lang={lang} incentivized={incentivized} />}
            {step === 3 && (
              <div className="space-y-2.5">
                {questions.map(({ id, item, correct }, i) => {
                  const review = flagged(id, correct);
                  const wrong = review && answers[id] !== undefined;
                  return (
                    <fieldset key={id} id={id} tabIndex={-1} disabled={submitting}
                      aria-describedby={wrong ? `${id}-help` : undefined}
                      className="min-w-0 rounded-lg outline-none">
                      <legend className="mb-1 text-sm font-bold leading-5">
                        <span className="mr-2 text-indigo-700">{i + 1}.</span>{item.q}
                      </legend>
                      <div className="grid gap-1.5 sm:grid-cols-3">
                        {item.opts.map((opt, index) => (
                          <label key={index} className={`flex min-h-9 cursor-pointer items-center gap-2 rounded-lg border px-2.5 py-1.5 text-[13px] leading-5 ${
                            review ? "border-amber-400 bg-amber-50" : answers[id] === index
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
                      {wrong && <p id={`${id}-help`} className="mt-1 text-sm text-amber-900">{item.explanation}</p>}
                    </fieldset>
                  );
                })}
                {needsReview && (
                  <p role="alert" className="text-sm font-semibold text-amber-900">
                    {missing ? t.quizMissingError : t.quizWrongError}
                  </p>
                )}
                {!onComplete && checked === answers && !needsReview && (
                  <p role="status" className="text-sm font-semibold text-emerald-800">{t.previewPass}</p>
                )}
              </div>
            )}
          </div>

          <div className="flex items-center justify-between gap-3 border-t border-slate-100 px-4 py-2 sm:px-6">
            <button type="button" disabled={submitting} onClick={() => setStep(step - 1)}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl px-2 text-sm font-semibold text-slate-600 hover:bg-slate-50">
              <ArrowLeft size={16} />{t.back}
            </button>
            {step === 3 ? (
              <button type="button" key="submit" onClick={checkAnswers} disabled={submitting} className={primary}>
                {submitting ? t.startingPracticeBtn : t.submitQuizBtn}<ArrowRight size={16} />
              </button>
            ) : (
              <button type="button" key={step} onClick={() => setStep(step + 1)} className={`${primary} ml-auto`}>
                {t.next}<ArrowRight size={16} />
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
}

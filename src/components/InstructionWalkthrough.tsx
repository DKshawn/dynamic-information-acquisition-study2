"use client";

import React, { useState } from "react";
import { EXPERIMENT_CONFIG } from "@/config/experiment";
import { formatMoney, Lang, TRANSLATIONS } from "@/lib/i18n";
import { BeliefIncentiveArm } from "@/types/experiment";

interface InstructionWalkthroughProps {
  lang: Lang;
  beliefIncentiveArm: BeliefIncentiveArm;
  onComplete: (quizAttempts: number) => Promise<void>;
}

export default function InstructionWalkthrough({
  lang,
  beliefIncentiveArm,
  onComplete,
}: InstructionWalkthroughProps) {
  const t = TRANSLATIONS[lang].instructions;
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [showFormula, setShowFormula] = useState(false);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [attempts, setAttempts] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const activeQuestions = [
    { id: "q1", q: t.questions.q1.q, opts: t.questions.q1.opts, correctIndex: 1 },
    { id: "q2", q: t.questions.q2.q, opts: t.questions.q2.opts, correctIndex: 2 },
    { id: "q3", q: t.questions.q3.q, opts: t.questions.q3.opts, correctIndex: 0 },
    { id: "q4", q: t.questions.q4.q, opts: t.questions.q4.opts, correctIndex: 1 },
    beliefIncentiveArm === "incentivized"
      ? {
          id: "q5_inc",
          q: t.questions.q5_inc.q,
          opts: t.questions.q5_inc.opts,
          correctIndex: 2,
        }
      : {
          id: "q5_noinc",
          q: t.questions.q5_noinc.q,
          opts: t.questions.q5_noinc.opts,
          correctIndex: 0,
        },
  ];

  const handleQuizSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const nextAttempts = attempts + 1;
    setAttempts(nextAttempts);

    for (const q of activeQuestions) {
      if (answers[q.id] === undefined) {
        setErrorMsg(t.quizMissingError);
        return;
      }
      if (answers[q.id] !== q.correctIndex) {
        setErrorMsg(t.quizWrongError(nextAttempts));
        return;
      }
    }

    setErrorMsg(null);
    setSubmitting(true);
    try {
      await onComplete(nextAttempts);
    } finally {
      setSubmitting(false);
    }
  };

  const lowEx = t.step3LowExample();
  const highEx = t.step3HighExample();

  return (
    <div className="mx-auto max-w-4xl rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
      <div className="mb-6 flex items-center justify-between border-b border-slate-100 pb-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            {t.headerEyebrow}
          </p>
          <h2 className="text-xl font-bold text-slate-900">
            {t.stepOf(step, 4, t.stepTitles[step - 1])}
          </h2>
        </div>
        <div className="flex gap-1.5">
          {[1, 2, 3, 4].map((s) => (
            <span
              key={s}
              className={`h-2.5 w-8 rounded-full ${
                s <= step ? "bg-slate-900" : "bg-slate-200"
              }`}
            />
          ))}
        </div>
      </div>

      {/* STEP 1 */}
      {step === 1 && (
        <div className="space-y-5 text-sm leading-relaxed text-slate-700">
          <p>
            {t.step1Intro(
              EXPERIMENT_CONFIG.practiceTrialsCount,
              EXPERIMENT_CONFIG.conditionMatchedReps * 12
            )}
          </p>

          <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50 shadow-xs">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={t.images.auto}
              alt="Round interface example"
              className="w-full h-auto block"
            />
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-1.5">
              <h3 className="font-bold text-slate-900">{t.step1Card1Title}</h3>
              <p className="text-xs leading-relaxed text-slate-600">
                {t.step1Card1Body(EXPERIMENT_CONFIG.maxSignalsPerTrial)}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-1.5">
              <h3 className="font-bold text-slate-900">{t.step1Card2Title}</h3>
              <p className="text-xs leading-relaxed text-slate-600">
                {t.step1Card2Body}
              </p>
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="button"
              onClick={() => setStep(2)}
              className="rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
            >
              {t.nextToStep2}
            </button>
          </div>
        </div>
      )}

      {/* STEP 2 */}
      {step === 2 && (
        <div className="space-y-5 text-sm leading-relaxed text-slate-700">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2">
            <h3 className="font-bold text-slate-900">{t.step2ModeTitle}</h3>
            <p className="text-xs leading-relaxed text-slate-700">
              {t.step2ModeIntro}
            </p>
            <ul className="list-disc pl-5 text-xs space-y-1 text-slate-700">
              <li>{t.step2ModeFast}</li>
              <li>{t.step2ModeSlow}</li>
              <li>{t.step2ModeSelfPaced}</li>
            </ul>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <p className="text-xs font-semibold text-slate-600">
                {t.step2Shot1Caption}
              </p>
              <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={t.images.selfPaced}
                  alt="Self-paced screenshot"
                  className="w-full h-auto block"
                />
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-semibold text-slate-600">
                {t.step2Shot2Caption}
              </p>
              <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={t.images.feedback}
                  alt="Feedback screenshot"
                  className="w-full h-auto block"
                />
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-blue-200 bg-blue-50 p-4 space-y-1.5 text-blue-950">
            <h3 className="font-bold text-sm">{t.step2SliderTitle}</h3>
            <p className="text-xs leading-relaxed">{t.step2SliderBody}</p>
          </div>

          <div className="flex justify-between pt-2">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              {t.backBtn}
            </button>
            <button
              type="button"
              onClick={() => setStep(3)}
              className="rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
            >
              {t.nextToStep3}
            </button>
          </div>
        </div>
      )}

      {/* STEP 3 */}
      {step === 3 && (
        <div className="space-y-4 text-sm leading-relaxed text-slate-700">
          <div className="rounded-xl bg-slate-50 p-4 border border-slate-200 space-y-2">
            <h3 className="font-semibold text-slate-900">{t.step3Pay1Title}</h3>
            <p className="text-xs leading-relaxed">
              {t.step3Pay1Body(formatMoney(EXPERIMENT_CONFIG.basePay, lang))}
            </p>
          </div>

          <div className="rounded-xl bg-slate-50 p-4 border border-slate-200 space-y-2.5">
            <h3 className="font-semibold text-slate-900">{t.step3Pay2Title}</h3>
            <p className="text-xs leading-relaxed">
              {t.step3Pay2Intro(
                formatMoney(EXPERIMENT_CONFIG.choiceTrialBudget, lang)
              )}
            </p>
            <div className="grid gap-3 md:grid-cols-2 text-xs">
              <div className="rounded-lg bg-white p-3 border border-slate-200">
                <p className="font-bold text-sky-900">
                  {t.step3LowTitle(
                    formatMoney(EXPERIMENT_CONFIG.stakes.low.amount, lang),
                    formatMoney(EXPERIMENT_CONFIG.stakes.low.costPerSignal, lang)
                  )}
                </p>
                <p className="mt-1 text-slate-600">
                  {lowEx.header}
                  <br />• {lowEx.rightLabel} <strong>{lowEx.rightEq}</strong>
                  <br />• {lowEx.wrongLabel} <strong>{lowEx.wrongEq}</strong>
                </p>
              </div>
              <div className="rounded-lg bg-white p-3 border border-slate-200">
                <p className="font-bold text-purple-900">
                  {t.step3HighTitle(
                    formatMoney(EXPERIMENT_CONFIG.stakes.high.amount, lang),
                    formatMoney(
                      EXPERIMENT_CONFIG.stakes.high.costPerSignal,
                      lang
                    )
                  )}
                </p>
                <p className="mt-1 text-slate-600">
                  {highEx.header}
                  <br />• {highEx.rightLabel} <strong>{highEx.rightEq}</strong>
                  <br />• {highEx.wrongLabel} <strong>{highEx.wrongEq}</strong>
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-xl bg-amber-50 p-4 border border-amber-200 space-y-2 text-amber-950">
            <h3 className="font-semibold">{t.step3BeliefTitle}</h3>
            {beliefIncentiveArm === "incentivized" ? (
              <>
                <p className="text-xs leading-relaxed">
                  {t.step3BeliefIncBody(
                    formatMoney(EXPERIMENT_CONFIG.beliefBonusAmount, lang)
                  )}
                </p>
                <button
                  type="button"
                  onClick={() => setShowFormula((v) => !v)}
                  className="text-xs font-semibold underline text-amber-900"
                >
                  {showFormula ? t.hideFormula : t.showFormula}
                </button>
                {showFormula && (
                  <p className="mt-1 rounded bg-white/80 p-2 text-xs font-mono text-slate-700">
                    {t.formulaText}
                  </p>
                )}
              </>
            ) : (
              <p className="text-xs leading-relaxed">
                {t.step3BeliefNoIncBody(
                  formatMoney(EXPERIMENT_CONFIG.noIncentiveFlatBonus, lang)
                )}
              </p>
            )}
          </div>

          <div className="flex justify-between pt-2">
            <button
              type="button"
              onClick={() => setStep(2)}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              {t.backBtn}
            </button>
            <button
              type="button"
              onClick={() => setStep(4)}
              className="rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
            >
              {t.nextToStep4}
            </button>
          </div>
        </div>
      )}

      {/* STEP 4 */}
      {step === 4 && (
        <form onSubmit={handleQuizSubmit} className="space-y-5">
          {activeQuestions.map((q) => (
            <div
              key={q.id}
              className="rounded-xl border border-slate-200 bg-slate-50 p-4"
            >
              <p className="mb-3 text-sm font-semibold text-slate-900">{q.q}</p>
              <div className="space-y-2">
                {q.opts.map((opt, idx) => (
                  <label
                    key={idx}
                    className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-transparent bg-white p-2.5 text-sm text-slate-700 hover:border-slate-300"
                  >
                    <input
                      type="radio"
                      name={q.id}
                      checked={answers[q.id] === idx}
                      onChange={() =>
                        setAnswers((prev) => ({ ...prev, [q.id]: idx }))
                      }
                      className="mt-1"
                    />
                    <span>{opt}</span>
                  </label>
                ))}
              </div>
            </div>
          ))}

          {errorMsg && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
              {errorMsg}
            </div>
          )}

          <div className="flex justify-between pt-2">
            <button
              type="button"
              onClick={() => setStep(3)}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              {t.reviewPayoffsBtn}
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-emerald-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
            >
              {submitting ? t.startingPracticeBtn : t.submitQuizBtn}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

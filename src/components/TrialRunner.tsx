"use client";

import React, { useEffect, useRef, useState } from "react";
import { EXPERIMENT_CONFIG } from "@/config/experiment";
import { formatMoney, Lang, TRANSLATIONS } from "@/lib/i18n";
import {
  BeliefIncentiveArm,
  CardOption,
  ClientTrial,
  CommittedRevision,
  ObservedSignalEvent,
  SliderLogEvent,
} from "@/types/experiment";

interface TrialRunnerProps {
  lang: Lang;
  participantId: string;
  beliefIncentiveArm: BeliefIncentiveArm;
  trial: ClientTrial;
  totalInBlock: number;
  onTrialFinished: () => void;
  previewState?: {
    signalsObserved: ObservedSignalEvent[];
    sliderPercent: number;
    pendingGuard?: PendingGuardState | null;
    feedback?: FeedbackState | null;
  };
}

interface FeedbackState {
  trueState: CardOption;
  chosenCard: CardOption;
  isCorrect: boolean;
  choiceNetPayoff: number;
  signalsCount: number;
}

interface PendingGuardState {
  clickedCard: CardOption;
  sliderBPercent: number;
  clickedActiveMs: number;
}

export default function TrialRunner({
  lang,
  participantId,
  beliefIncentiveArm,
  trial,
  totalInBlock,
  onTrialFinished,
  previewState,
}: TrialRunnerProps) {
  const t = TRANSLATIONS[lang].trial;

  const initPercent = previewState
    ? previewState.sliderPercent
    : Math.round(trial.priorB * 100);
  const [sliderPercent, setSliderPercent] = useState<number>(initPercent);
  const [signalsObserved, setSignalsObserved] = useState<ObservedSignalEvent[]>(
    previewState?.signalsObserved ?? []
  );
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<FeedbackState | null>(
    previewState?.feedback ?? null
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [pendingGuard, setPendingGuard] = useState<PendingGuardState | null>(
    previewState?.pendingGuard ?? null
  );

  const trialStartPerfRef = useRef<number>(0);
  const pausedMsTotalRef = useRef<number>(0);
  const guardPausedAtPerfRef = useRef<number | null>(null);
  const pendingGuardRef = useRef<PendingGuardState | null>(null);

  const signalsObservedRef = useRef<ObservedSignalEvent[]>([]);
  const sliderEventsRef = useRef<SliderLogEvent[]>([]);
  const committedRevisionsRef = useRef<CommittedRevision[]>([]);
  const lastCommittedRef = useRef<number>(trial.priorB);
  const mismatchGuardCountRef = useRef<number>(0);
  const hasEndedRef = useRef<boolean>(false);

  const getActiveElapsedMs = () => {
    const now =
      guardPausedAtPerfRef.current !== null
        ? guardPausedAtPerfRef.current
        : performance.now();
    return Math.max(
      0,
      Math.round(now - trialStartPerfRef.current - pausedMsTotalRef.current)
    );
  };

  useEffect(() => {
    if (previewState) return;
    trialStartPerfRef.current = performance.now();
    pausedMsTotalRef.current = 0;
    guardPausedAtPerfRef.current = null;
    pendingGuardRef.current = null;
    hasEndedRef.current = false;
    signalsObservedRef.current = [];
    sliderEventsRef.current = [];
    committedRevisionsRef.current = [];
    lastCommittedRef.current = trial.priorB;
    mismatchGuardCountRef.current = 0;

    setSliderPercent(Math.round(trial.priorB * 100));
    setSignalsObserved([]);
    setFeedback(null);
    setErrorMsg(null);
    setSubmitting(false);
    setPendingGuard(null);

    if (trial.supplyMode === "self_paced" || !trial.refreshIntervalMs) {
      return;
    }

    const intervalMs = trial.refreshIntervalMs;
    const pollerId = window.setInterval(() => {
      if (hasEndedRef.current || pendingGuardRef.current !== null) return;
      const currentCount = signalsObservedRef.current.length;
      if (currentCount >= trial.signals.length) {
        window.clearInterval(pollerId);
        return;
      }

      const activeMs = Math.max(
        0,
        performance.now() - trialStartPerfRef.current - pausedMsTotalRef.current
      );
      const nextTargetMs = (currentCount + 1) * intervalMs;
      if (activeMs >= nextTargetMs) {
        const nextStep = currentCount + 1;
        const nextEvent: ObservedSignalEvent = {
          step: nextStep,
          signal: trial.signals[currentCount],
          arrivedAtMs: Math.round(activeMs),
        };
        const updated = [...signalsObservedRef.current, nextEvent];
        signalsObservedRef.current = updated;
        setSignalsObserved(updated);
      }
    }, 50);

    return () => {
      window.clearInterval(pollerId);
    };
  }, [trial, previewState]);

  const handleDrawSelfPacedSignal = () => {
    if (hasEndedRef.current || feedback || pendingGuardRef.current !== null) return;
    const currentCount = signalsObservedRef.current.length;
    if (currentCount >= trial.signals.length) return;
    const nextEvent: ObservedSignalEvent = {
      step: currentCount + 1,
      signal: trial.signals[currentCount],
      arrivedAtMs: getActiveElapsedMs(),
    };
    const updated = [...signalsObservedRef.current, nextEvent];
    signalsObservedRef.current = updated;
    setSignalsObserved(updated);
  };

  const logSliderEvent = (
    eventType: SliderLogEvent["eventType"],
    percentVal: number
  ) => {
    const prob = Number((percentVal / 100).toFixed(2));
    const tMs = getActiveElapsedMs();
    const signalStep = signalsObservedRef.current.length;

    sliderEventsRef.current.push({
      tMs,
      eventType,
      value: prob,
      signalStep,
    });

    if (eventType === "commit" && prob !== lastCommittedRef.current) {
      lastCommittedRef.current = prob;
      committedRevisionsRef.current.push({
        tMs,
        value: prob,
        signalStep,
      });
    }
  };

  const submitFinalDecision = async (
    chosenCard: CardOption,
    stoppingTimeMs: number,
    mismatchConfirmed: boolean
  ) => {
    if (hasEndedRef.current || submitting) return;
    hasEndedRef.current = true;
    setSubmitting(true);
    setErrorMsg(null);

    const finalReport = Number((sliderPercent / 100).toFixed(2));

    if (finalReport !== lastCommittedRef.current) {
      committedRevisionsRef.current.push({
        tMs: stoppingTimeMs,
        value: finalReport,
        signalStep: signalsObservedRef.current.length,
      });
    }

    try {
      const res = await fetch("/api/trial/save", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          participantId,
          trialIndex: trial.trialIndex,
          isPractice: trial.isPractice,
          signalsObserved: signalsObservedRef.current,
          sliderEvents: sliderEventsRef.current,
          committedRevisions: committedRevisionsRef.current,
          finalReport,
          stoppingTimeMs,
          chosenCard,
          mismatchGuardCount: mismatchGuardCountRef.current,
          mismatchConfirmed,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to save trial");
      }

      setFeedback({
        trueState: data.trueState,
        chosenCard,
        isCorrect: data.isCorrect,
        choiceNetPayoff: data.choiceNetPayoff,
        signalsCount: signalsObservedRef.current.length,
      });
    } catch (err) {
      hasEndedRef.current = false;
      setErrorMsg(
        err instanceof Error ? err.message : "Network error while saving trial."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleChooseCardClick = (chosenCard: CardOption) => {
    if (hasEndedRef.current || submitting || pendingGuardRef.current !== null) return;

    const activeMs = Math.max(1, getActiveElapsedMs());
    const isMismatch =
      (sliderPercent < 45 && chosenCard === "B") ||
      (sliderPercent > 55 && chosenCard === "A");

    if (isMismatch) {
      mismatchGuardCountRef.current += 1;
      guardPausedAtPerfRef.current = performance.now();
      const guardObj: PendingGuardState = {
        clickedCard: chosenCard,
        sliderBPercent: sliderPercent,
        clickedActiveMs: activeMs,
      };
      pendingGuardRef.current = guardObj;
      setPendingGuard(guardObj);
      return;
    }

    submitFinalDecision(chosenCard, activeMs, false);
  };

  const handleGuardGoBack = () => {
    if (guardPausedAtPerfRef.current !== null) {
      pausedMsTotalRef.current += performance.now() - guardPausedAtPerfRef.current;
      guardPausedAtPerfRef.current = null;
    }
    pendingGuardRef.current = null;
    setPendingGuard(null);
  };

  const handleGuardConfirm = () => {
    if (!pendingGuardRef.current) return;
    const { clickedCard, clickedActiveMs } = pendingGuardRef.current;
    pendingGuardRef.current = null;
    setPendingGuard(null);
    submitFinalDecision(clickedCard, clickedActiveMs, true);
  };

  const countA = signalsObserved.filter((s) => s.signal === "A").length;
  const countB = signalsObserved.filter((s) => s.signal === "B").length;
  const priorAPct = Math.round((1 - trial.priorB) * 100);
  const priorBPct = Math.round(trial.priorB * 100);
  const sliderAPct = 100 - sliderPercent;
  const sliderBPct = sliderPercent;
  const signalCostTotal = signalsObserved.length * trial.costPerSignal;
  const netWinPayoff =
    EXPERIMENT_CONFIG.choiceTrialBudget + trial.stakeAmount - signalCostTotal;
  const netLossPayoff = EXPERIMENT_CONFIG.choiceTrialBudget - signalCostTotal;

  const favoredSliderCard: "A" | "B" | "even" =
    sliderPercent < 50 ? "A" : sliderPercent > 50 ? "B" : "even";

  return (
    <div className="mx-auto max-w-4xl space-y-5 relative">
      {/* Soft Confirmation Guard Modal */}
      {pendingGuard && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 px-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl space-y-4">
            <div className="flex items-center gap-2 text-amber-700">
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-amber-100 text-xs font-extrabold">
                !
              </span>
              <h3 className="text-base font-bold text-slate-900">
                {t.guardTitle}
              </h3>
            </div>
            <p className="text-sm leading-relaxed text-slate-700">
              {t.guardBody(
                pendingGuard.sliderBPercent < 50 ? "A" : "B",
                100 - pendingGuard.sliderBPercent,
                pendingGuard.sliderBPercent,
                pendingGuard.clickedCard
              )}
            </p>
            <p className="text-xs text-slate-500">{t.guardPauseNote}</p>
            <div className="grid grid-cols-2 gap-3 pt-2">
              <button
                type="button"
                onClick={handleGuardGoBack}
                className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold text-slate-800 hover:bg-slate-50"
              >
                {t.guardGoBack}
              </button>
              <button
                type="button"
                onClick={handleGuardConfirm}
                className={`rounded-xl px-4 py-2.5 text-sm font-bold text-white ${
                  pendingGuard.clickedCard === "A"
                    ? "bg-blue-600 hover:bg-blue-700"
                    : "bg-red-600 hover:bg-red-700"
                }`}
              >
                {t.guardConfirm(pendingGuard.clickedCard)}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Top Progress & Treatment Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-5 py-3 shadow-xs">
        <div className="flex items-center gap-3">
          <span
            className={`rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wide ${
              trial.isPractice
                ? "bg-amber-100 text-amber-900"
                : "bg-slate-900 text-white"
            }`}
          >
            {trial.isPractice
              ? t.practiceBadge(trial.trialIndex, totalInBlock)
              : t.mainBadge(trial.trialIndex, totalInBlock)}
          </span>
          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
            {t.supplyLabel}{" "}
            {trial.supplyMode === "fast"
              ? t.supplyFast
              : trial.supplyMode === "slow"
              ? t.supplySlow
              : t.supplySelfPaced}
          </span>
          <span
            className={`rounded-full px-3 py-1 text-xs font-semibold ${
              trial.stakeLevel === "high"
                ? "bg-purple-100 text-purple-900"
                : "bg-sky-100 text-sky-900"
            }`}
          >
            {t.prizeLabel} {formatMoney(trial.stakeAmount, lang)} (
            {trial.stakeLevel === "high" ? t.stakeHigh : t.stakeLow})
          </span>
        </div>

        <span
          className={`rounded-full px-3 py-1 text-xs font-semibold ${
            beliefIncentiveArm === "incentivized"
              ? "bg-emerald-100 text-emerald-900"
              : "bg-slate-100 text-slate-600"
          }`}
        >
          {beliefIncentiveArm === "incentivized"
            ? t.beliefBonusInc
            : t.beliefBonusFlat(
                formatMoney(EXPERIMENT_CONFIG.noIncentiveFlatBonus, lang)
              )}
        </span>
      </div>

      {/* Permanent Prior, Accuracy & Budget Banner */}
      <div className="grid gap-4 md:grid-cols-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            {t.priorTitle}
          </p>
          <div className="mt-1.5 flex items-baseline justify-between text-sm font-bold">
            <span className="text-blue-700">
              {t.cardA}: {priorAPct}%
            </span>
            <span className="text-red-700">
              {t.cardB}: {priorBPct}%
            </span>
          </div>
          <div className="mt-2 flex h-3 w-full overflow-hidden rounded-full bg-slate-100">
            <div className="bg-blue-600" style={{ width: `${priorAPct}%` }} />
            <div className="bg-red-600" style={{ width: `${priorBPct}%` }} />
          </div>
        </div>

        <div className="border-t pt-3 md:border-t-0 md:border-l md:pl-4 md:pt-0 border-slate-100">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            {t.accuracyTitle}
          </p>
          <p className="mt-1.5 text-lg font-bold text-slate-900">
            {t.accuracyValue(Math.round(trial.signalDiagnosticity * 100))}
          </p>
          <p className="text-xs text-slate-500">{t.accuracySub}</p>
        </div>

        <div className="border-t pt-3 md:border-t-0 md:border-l md:pl-4 md:pt-0 border-slate-100">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            {t.payoffTitle}
          </p>
          <p className="mt-1.5 text-sm font-semibold text-slate-800">
            {t.feePerSignal(
              formatMoney(trial.costPerSignal, lang),
              signalsObserved.length,
              trial.signals.length
            )}
          </p>
          <p className="text-xs text-slate-600">
            {t.ifRight}{" "}
            <strong className="text-emerald-700">
              {formatMoney(netWinPayoff, lang)}
            </strong>{" "}
            | {t.ifWrong}{" "}
            <strong>{formatMoney(netLossPayoff, lang)}</strong>
          </p>
        </div>
      </div>

      {/* Signal Stream Panel */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-4">
            <div className="rounded-xl bg-blue-50 px-4 py-2 border border-blue-200">
              <span className="text-xs font-semibold uppercase text-blue-700">
                {t.signalsForA}
              </span>
              <div className="text-2xl font-extrabold text-blue-800">
                {countA}
              </div>
            </div>
            <div className="rounded-xl bg-red-50 px-4 py-2 border border-red-200">
              <span className="text-xs font-semibold uppercase text-red-700">
                {t.signalsForB}
              </span>
              <div className="text-2xl font-extrabold text-red-800">
                {countB}
              </div>
            </div>
          </div>

          {!feedback && trial.supplyMode === "self_paced" && (
            <button
              type="button"
              onClick={handleDrawSelfPacedSignal}
              disabled={
                signalsObserved.length >= trial.signals.length ||
                submitting ||
                pendingGuard !== null
              }
              className="rounded-xl bg-indigo-600 px-5 py-3 text-sm font-bold text-white shadow-xs hover:bg-indigo-700 disabled:opacity-40"
            >
              {signalsObserved.length >= trial.signals.length
                ? t.maxSignalsReached
                : t.drawNextSignal(formatMoney(trial.costPerSignal, lang))}
            </button>
          )}
        </div>

        <div className="min-h-[84px] rounded-xl border border-slate-200 bg-slate-50 p-3">
          {signalsObserved.length === 0 ? (
            <p className="py-4 text-center text-sm text-slate-500">
              {trial.supplyMode === "self_paced"
                ? t.emptySelfPaced
                : t.emptyAuto}
            </p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {signalsObserved.map((ev) => (
                <div
                  key={ev.step}
                  className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold border ${
                    ev.signal === "A"
                      ? "bg-blue-100 text-blue-900 border-blue-300"
                      : "bg-red-100 text-red-900 border-red-300"
                  }`}
                >
                  <span className="opacity-60">#{ev.step}</span>
                  <span>{ev.signal === "A" ? t.cardA : t.cardB}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Symmetric Mouse Probability Slider + Card Choice Panel */}
      {!feedback ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-6">
          <div>
            <p className="text-sm font-bold text-slate-900 text-center">
              {t.reportTitle}
            </p>
            <p className="mb-3 text-xs text-slate-500 text-center">
              {t.reportSub}
            </p>

            {/* Symmetric Left=A Blue / Right=B Red Live Readout */}
            <div className="grid grid-cols-3 items-center gap-2 mb-3">
              <div
                className={`rounded-xl border px-4 py-2.5 text-left transition-all ${
                  favoredSliderCard === "A"
                    ? "border-blue-500 bg-blue-50 shadow-xs"
                    : "border-slate-200 bg-slate-50 opacity-75"
                }`}
              >
                <div className="text-xs font-semibold uppercase text-blue-700">
                  {t.cardAChance}
                </div>
                <div className="text-2xl font-extrabold text-blue-800">
                  {sliderAPct}%
                </div>
              </div>

              <div className="text-center">
                <span
                  className={`inline-block rounded-full px-3 py-1 text-xs font-bold ${
                    favoredSliderCard === "A"
                      ? "bg-blue-100 text-blue-800"
                      : favoredSliderCard === "B"
                      ? "bg-red-100 text-red-800"
                      : "bg-slate-100 text-slate-700"
                  }`}
                >
                  {favoredSliderCard === "A"
                    ? t.leaningA
                    : favoredSliderCard === "B"
                    ? t.leaningB
                    : t.evenSplit}
                </span>
              </div>

              <div
                className={`rounded-xl border px-4 py-2.5 text-right transition-all ${
                  favoredSliderCard === "B"
                    ? "border-red-500 bg-red-50 shadow-xs"
                    : "border-slate-200 bg-slate-50 opacity-75"
                }`}
              >
                <div className="text-xs font-semibold uppercase text-red-700">
                  {t.cardBChance}
                </div>
                <div className="text-2xl font-extrabold text-red-800">
                  {sliderBPct}%
                </div>
              </div>
            </div>

            <div className="px-1 pt-2 pb-1">
              <input
                type="range"
                min={0}
                max={100}
                step={1}
                value={sliderPercent}
                disabled={submitting || pendingGuard !== null}
                onKeyDown={(e) => e.preventDefault()}
                onPointerDown={() => logSliderEvent("drag_start", sliderPercent)}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setSliderPercent(val);
                  logSliderEvent("move", val);
                }}
                onPointerUp={(e) => {
                  const val = Number((e.target as HTMLInputElement).value);
                  logSliderEvent("commit", val);
                }}
                className="belief-slider"
              />
              <div className="mt-2 flex justify-between text-xs font-semibold text-slate-500">
                <span className="text-blue-700">{t.tick100A}</span>
                <span>{t.tick75A}</span>
                <span>{t.tick50}</span>
                <span>{t.tick75B}</span>
                <span className="text-red-700">{t.tick100B}</span>
              </div>
            </div>
          </div>

          {errorMsg && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-700">
              {errorMsg}
            </div>
          )}

          <div className="grid grid-cols-2 gap-6 pt-3 border-t border-slate-100">
            <button
              type="button"
              disabled={submitting || pendingGuard !== null}
              onClick={() => handleChooseCardClick("A")}
              className="rounded-xl bg-blue-600 px-6 py-4 text-base font-bold text-white shadow-xs hover:bg-blue-700 disabled:opacity-50"
            >
              {t.chooseABtn}
            </button>
            <button
              type="button"
              disabled={submitting || pendingGuard !== null}
              onClick={() => handleChooseCardClick("B")}
              className="rounded-xl bg-red-600 px-6 py-4 text-base font-bold text-white shadow-xs hover:bg-red-700 disabled:opacity-50"
            >
              {t.chooseBBtn}
            </button>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs text-center space-y-4">
          <div
            className={`mx-auto inline-flex rounded-full px-4 py-1 text-sm font-bold ${
              feedback.isCorrect
                ? "bg-emerald-100 text-emerald-800"
                : "bg-rose-100 text-rose-800"
            }`}
          >
            {feedback.isCorrect ? t.feedbackCorrect : t.feedbackIncorrect}
          </div>
          <h3 className="text-lg font-bold text-slate-900">
            {t.feedbackHeadline(feedback.trueState, feedback.chosenCard)}
          </h3>
          <p className="text-sm text-slate-600">
            {t.feedbackSignals} <strong>{feedback.signalsCount}</strong> |{" "}
            {t.feedbackNetPayoff}{" "}
            <strong className="text-slate-900">
              {formatMoney(feedback.choiceNetPayoff, lang)}
            </strong>
            {trial.isPractice && t.feedbackPracticeNote}
          </p>
          <div>
            <button
              type="button"
              onClick={onTrialFinished}
              className="rounded-xl bg-slate-900 px-6 py-3 text-sm font-bold text-white hover:bg-slate-800"
            >
              {trial.isPractice && trial.trialIndex === totalInBlock
                ? t.nextFinishPractice
                : !trial.isPractice && trial.trialIndex === totalInBlock
                ? t.nextViewSummary
                : t.nextRound}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

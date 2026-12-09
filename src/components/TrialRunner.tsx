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
    hasStarted?: boolean;
    signalsObserved: ObservedSignalEvent[];
    sliderPercent: number;
    nextSignalProgressPct?: number;
    nextSignalRemainingSec?: string;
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

  const [hasStarted, setHasStarted] = useState<boolean>(
    previewState ? (previewState.hasStarted ?? true) : false
  );
  const [sliderPercent, setSliderPercent] = useState<number>(initPercent);
  const [signalsObserved, setSignalsObserved] = useState<ObservedSignalEvent[]>(
    previewState?.signalsObserved ?? []
  );
  const [nextSignalProgressPct, setNextSignalProgressPct] = useState<number>(
    previewState?.nextSignalProgressPct ?? 0
  );
  const [nextSignalRemainingSec, setNextSignalRemainingSec] = useState<string>(
    previewState?.nextSignalRemainingSec ??
      ((trial.refreshIntervalMs ?? 1000) / 1000).toFixed(1)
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

  // Reset per-round state whenever `trial` changes
  useEffect(() => {
    if (previewState) return;
    trialStartPerfRef.current = 0;
    pausedMsTotalRef.current = 0;
    guardPausedAtPerfRef.current = null;
    pendingGuardRef.current = null;
    hasEndedRef.current = false;
    signalsObservedRef.current = [];
    sliderEventsRef.current = [];
    committedRevisionsRef.current = [];
    lastCommittedRef.current = trial.priorB;
    mismatchGuardCountRef.current = 0;

    setHasStarted(false);
    setSliderPercent(Math.round(trial.priorB * 100));
    setSignalsObserved([]);
    setNextSignalProgressPct(0);
    setNextSignalRemainingSec(
      ((trial.refreshIntervalMs ?? 1000) / 1000).toFixed(1)
    );
    setFeedback(null);
    setErrorMsg(null);
    setSubmitting(false);
    setPendingGuard(null);
  }, [trial, previewState]);

  // Start automatic signal timer & smooth countdown bar ONLY after Start Round is clicked
  useEffect(() => {
    if (previewState || !hasStarted) return;
    if (trial.supplyMode === "self_paced" || !trial.refreshIntervalMs) {
      return;
    }

    const intervalMs = trial.refreshIntervalMs;
    const pollerId = window.setInterval(() => {
      if (hasEndedRef.current || pendingGuardRef.current !== null) return;
      const currentCount = signalsObservedRef.current.length;
      if (currentCount >= trial.signals.length) {
        setNextSignalProgressPct(100);
        setNextSignalRemainingSec("0.0");
        window.clearInterval(pollerId);
        return;
      }

      const activeMs = Math.max(
        0,
        performance.now() - trialStartPerfRef.current - pausedMsTotalRef.current
      );
      const prevTargetMs = currentCount * intervalMs;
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

        if (updated.length >= trial.signals.length) {
          setNextSignalProgressPct(100);
          setNextSignalRemainingSec("0.0");
          window.clearInterval(pollerId);
        } else {
          setNextSignalProgressPct(0);
          setNextSignalRemainingSec((intervalMs / 1000).toFixed(1));
        }
      } else {
        const elapsedInCycle = Math.min(
          intervalMs,
          Math.max(0, activeMs - prevTargetMs)
        );
        setNextSignalProgressPct(
          Math.round((elapsedInCycle / intervalMs) * 100)
        );
        setNextSignalRemainingSec(
          Math.max(0, (nextTargetMs - activeMs) / 1000).toFixed(1)
        );
      }
    }, 50);

    return () => {
      window.clearInterval(pollerId);
    };
  }, [hasStarted, trial, previewState]);

  const handleStartRound = () => {
    trialStartPerfRef.current = performance.now();
    pausedMsTotalRef.current = 0;
    guardPausedAtPerfRef.current = null;
    setHasStarted(true);
  };

  const handleDrawSelfPacedSignal = () => {
    if (
      !hasStarted ||
      hasEndedRef.current ||
      feedback ||
      pendingGuardRef.current !== null
    ) {
      return;
    }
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
    if (!hasStarted) return;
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
    if (
      !hasStarted ||
      hasEndedRef.current ||
      submitting ||
      pendingGuardRef.current !== null
    ) {
      return;
    }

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
      pausedMsTotalRef.current +=
        performance.now() - guardPausedAtPerfRef.current;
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

  const supplyModeLabel =
    trial.supplyMode === "fast"
      ? t.supplyFast
      : trial.supplyMode === "slow"
      ? t.supplySlow
      : t.supplySelfPaced;

  const supplyBadgeClass =
    trial.supplyMode === "fast"
      ? "bg-amber-50 text-amber-900 border border-amber-200"
      : trial.supplyMode === "slow"
      ? "bg-indigo-50 text-indigo-900 border border-indigo-200"
      : "bg-teal-50 text-teal-900 border border-teal-200";

  const favoredSliderCard: "A" | "B" | "even" =
    sliderPercent < 50 ? "A" : sliderPercent > 50 ? "B" : "even";

  const allSignalsArrived = signalsObserved.length >= trial.signals.length;

  return (
    <div className="mx-auto max-w-4xl space-y-4 relative">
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

      {/* Compact Top Bar: Round Progress + Speed on Left, Quiet Constant Rules on Right */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 shadow-2xs">
        <div className="flex flex-wrap items-center gap-2">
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
          <span
            className={`rounded-full px-3 py-1 text-xs font-bold ${supplyBadgeClass}`}
          >
            {supplyModeLabel}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
            {t.accuracyQuietBadge(Math.round(trial.signalDiagnosticity * 100))}
          </span>
          <span
            className={`rounded-full px-2.5 py-1 text-xs font-medium ${
              beliefIncentiveArm === "incentivized"
                ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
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
      </div>

      {/* Prominent 2-Column Dynamic Setup Banner: ① Prior Odds & ② Auto-Calculated Live Payoff */}
      <div className="grid gap-4 md:grid-cols-2">
        {/* ① Starting Prior Odds */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-600">
              {t.priorTitle}
            </p>
            <span
              className={`shrink-0 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-bold ${
                priorAPct === 50
                  ? "bg-slate-100 text-slate-700"
                  : priorAPct > 50
                  ? "bg-blue-100 text-blue-900"
                  : "bg-red-100 text-red-900"
              }`}
            >
              {priorAPct === 50
                ? t.priorEvenTag
                : priorAPct > 50
                ? t.priorFavoursTag("A", priorAPct)
                : t.priorFavoursTag("B", priorBPct)}
            </span>
          </div>

          <div className="mt-2.5 flex items-baseline justify-between">
            <div className="text-blue-700">
              <span className="text-xs font-bold uppercase">{t.cardA}</span>
              <div className="text-2xl font-extrabold leading-tight">
                {priorAPct}%
              </div>
            </div>
            <div className="text-right text-red-700">
              <span className="text-xs font-bold uppercase">{t.cardB}</span>
              <div className="text-2xl font-extrabold leading-tight">
                {priorBPct}%
              </div>
            </div>
          </div>

          <div className="mt-2.5 flex h-3 w-full overflow-hidden rounded-full bg-slate-100">
            <div className="bg-blue-600" style={{ width: `${priorAPct}%` }} />
            <div className="bg-red-600" style={{ width: `${priorBPct}%` }} />
          </div>
        </div>

        {/* ② Live Choice Payoff (Auto-Calculated) */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-600">
              {t.payoffTitle}
            </p>
            <span
              className={`shrink-0 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-bold ${
                trial.stakeLevel === "high"
                  ? "bg-purple-100 text-purple-900 border border-purple-200"
                  : "bg-sky-100 text-sky-900 border border-sky-200"
              }`}
            >
              {trial.stakeLevel === "high"
                ? t.stakeBadgeHigh(formatMoney(trial.stakeAmount, lang))
                : t.stakeBadgeLow(formatMoney(trial.stakeAmount, lang))}
            </span>
          </div>

          <div className="mt-2.5 grid grid-cols-2 gap-2.5">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/80 px-3 py-2">
              <span className="block text-[11px] font-bold uppercase text-emerald-800">
                {t.ifRight}
              </span>
              <span className="text-xl font-extrabold text-emerald-900">
                {formatMoney(netWinPayoff, lang)}
              </span>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
              <span className="block text-[11px] font-bold uppercase text-slate-600">
                {t.ifWrong}
              </span>
              <span className="text-xl font-extrabold text-slate-800">
                {formatMoney(netLossPayoff, lang)}
              </span>
            </div>
          </div>

          <p className="mt-2 text-xs font-medium text-slate-500">
            {t.feeSubline(
              formatMoney(trial.costPerSignal, lang),
              signalsObserved.length,
              trial.signals.length
            )}
          </p>
        </div>
      </div>

      {/* Per-Round Ready Gate (Shown before participant starts the signal timer) */}
      {!hasStarted && !feedback ? (
        <div className="rounded-2xl border-2 border-slate-300 bg-white p-8 text-center shadow-xs space-y-4">
          <div className="mx-auto inline-flex items-center gap-2 rounded-full bg-slate-100 px-3.5 py-1 text-xs font-bold text-slate-700">
            <span>{supplyModeLabel}</span>
          </div>
          <h3 className="text-lg font-extrabold text-slate-900">
            {t.readyGateTitle}
          </h3>
          <p className="mx-auto max-w-lg text-sm leading-relaxed text-slate-600">
            {t.readyGateSub(supplyModeLabel)}
          </p>
          <div className="pt-1">
            <button
              type="button"
              onClick={handleStartRound}
              className="rounded-xl bg-slate-900 px-8 py-3.5 text-base font-bold text-white shadow-xs hover:bg-slate-800 cursor-pointer"
            >
              {t.startRoundBtn}
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* ③ Signal Stream Panel: Left=Card A, Center=Action/Countdown, Right=Card B */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
            <div className="mb-3.5 grid grid-cols-3 items-center gap-3">
              {/* Left = Card A Counter */}
              <div className="justify-self-start rounded-xl border border-blue-200 bg-blue-50 px-4 py-2 text-left min-w-[128px]">
                <span className="text-xs font-bold uppercase text-blue-700">
                  ③ {t.signalsForA}
                </span>
                <div className="text-2xl font-extrabold text-blue-900 leading-tight">
                  {countA}
                </div>
              </div>

              {/* Center = Self-Paced Draw Button OR Auto Countdown Bar */}
              <div className="justify-self-center w-full max-w-[240px] text-center">
                {!feedback && trial.supplyMode === "self_paced" && (
                  <button
                    type="button"
                    onClick={handleDrawSelfPacedSignal}
                    disabled={
                      allSignalsArrived || submitting || pendingGuard !== null
                    }
                    className="w-full rounded-xl bg-indigo-600 px-4 py-2.5 text-xs sm:text-sm font-bold text-white shadow-2xs hover:bg-indigo-700 disabled:opacity-40 cursor-pointer"
                  >
                    {allSignalsArrived
                      ? t.maxSignalsReached
                      : t.drawNextSignal(formatMoney(trial.costPerSignal, lang))}
                  </button>
                )}

                {!feedback &&
                  trial.supplyMode !== "self_paced" &&
                  !allSignalsArrived && (
                    <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2">
                      <div className="text-xs font-semibold text-slate-700">
                        {t.nextSignalIn(nextSignalRemainingSec)}
                      </div>
                      <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-200">
                        <div
                          className="h-full rounded-full bg-slate-700 transition-[width] duration-75"
                          style={{ width: `${nextSignalProgressPct}%` }}
                        />
                      </div>
                    </div>
                  )}

                {!feedback &&
                  trial.supplyMode !== "self_paced" &&
                  allSignalsArrived && (
                    <span className="inline-block rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-900">
                      {t.maxSignalsReached}
                    </span>
                  )}
              </div>

              {/* Right = Card B Counter */}
              <div className="justify-self-end rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-right min-w-[128px]">
                <span className="text-xs font-bold uppercase text-red-700">
                  {t.signalsForB}
                </span>
                <div className="text-2xl font-extrabold text-red-900 leading-tight">
                  {countB}
                </div>
              </div>
            </div>

            {/* Signal Chips Tray */}
            <div className="min-h-[76px] rounded-xl border border-slate-200 bg-slate-50 p-3">
              {signalsObserved.length === 0 ? (
                <p className="py-3.5 text-center text-sm text-slate-500">
                  {trial.supplyMode === "self_paced"
                    ? t.emptySelfPaced
                    : t.emptyAuto}
                </p>
              ) : (
                <div className="flex flex-wrap items-center gap-2">
                  {signalsObserved.map((ev, idx) => {
                    const isLatest =
                      idx === signalsObserved.length - 1 && !feedback;
                    return (
                      <div
                        key={ev.step}
                        className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold border transition-all ${
                          ev.signal === "A"
                            ? isLatest
                              ? "bg-blue-100 text-blue-950 border-blue-500 ring-2 ring-blue-400/60 shadow-2xs"
                              : "bg-blue-50 text-blue-900 border-blue-200"
                            : isLatest
                            ? "bg-red-100 text-red-950 border-red-500 ring-2 ring-red-400/60 shadow-2xs"
                            : "bg-red-50 text-red-900 border-red-200"
                        }`}
                      >
                        <span className="opacity-60">#{ev.step}</span>
                        <span>{ev.signal === "A" ? t.cardA : t.cardB}</span>
                        {isLatest && (
                          <span
                            className={`ml-0.5 rounded px-1.5 py-0.5 text-[10px] font-extrabold leading-none text-white ${
                              ev.signal === "A" ? "bg-blue-700" : "bg-red-700"
                            }`}
                          >
                            {t.latestBadge}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* 20-Signal Cap Reached Notice */}
            {!feedback && allSignalsArrived && (
              <div className="mt-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-center text-xs font-semibold text-amber-950">
                {t.allSignalsDoneBanner(trial.signals.length)}
              </div>
            )}
          </div>

          {/* ④ Symmetric Mouse Probability Slider + Card Choice Panel */}
          {!feedback ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-5">
              <div>
                <p className="text-sm font-bold text-slate-900 text-center">
                  ④ {t.reportTitle}
                </p>
                <p className="mb-3 text-xs text-slate-500 text-center">
                  {t.reportSub}
                </p>

                {/* Symmetric Left=A Blue / Right=B Red Live Readout */}
                <div className="grid grid-cols-3 items-center gap-2 mb-3">
                  <div
                    className={`rounded-xl border px-4 py-2 text-left transition-all ${
                      favoredSliderCard === "A"
                        ? "border-blue-500 bg-blue-50 shadow-2xs"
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
                    className={`rounded-xl border px-4 py-2 text-right transition-all ${
                      favoredSliderCard === "B"
                        ? "border-red-500 bg-red-50 shadow-2xs"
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

                <div className="px-1 pt-0.5 pb-1">
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={1}
                    value={sliderPercent}
                    disabled={submitting || pendingGuard !== null}
                    onKeyDown={(e) => e.preventDefault()}
                    onPointerDown={() =>
                      logSliderEvent("drag_start", sliderPercent)
                    }
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setSliderPercent(val);
                      logSliderEvent("move", val);
                    }}
                    onPointerUp={(e) => {
                      const val = Number((e.target as HTMLInputElement).value);
                      logSliderEvent("commit", val);
                    }}
                    className="belief-slider block"
                  />

                  {/* Prior Reference Marker Aligned Pixel-Perfectly with 38px Range Thumb Center */}
                  <div className="relative h-6 mt-0.5">
                    <div
                      className="absolute top-0 -translate-x-1/2"
                      style={{
                        left: `calc(19px + (100% - 38px) * ${trial.priorB})`,
                      }}
                    >
                      <span
                        className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-bold whitespace-nowrap border ${
                          priorAPct === 50
                            ? "bg-slate-100 text-slate-700 border-slate-300"
                            : priorAPct > 50
                            ? "bg-blue-50 text-blue-800 border-blue-200"
                            : "bg-red-50 text-red-800 border-red-200"
                        }`}
                      >
                        {t.priorMarkerLabel(priorAPct, priorBPct)}
                      </span>
                    </div>
                  </div>

                  <div className="mt-0.5 flex justify-between text-xs font-semibold text-slate-500">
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
                  className={`rounded-xl px-6 py-3.5 text-base font-bold transition-all duration-150 disabled:opacity-50 cursor-pointer ${
                    favoredSliderCard === "B"
                      ? "border border-blue-200 bg-blue-50/50 text-blue-700/75 hover:bg-blue-100/70 hover:text-blue-800"
                      : "border border-blue-600 bg-blue-600 text-white shadow-xs ring-2 ring-blue-600/20 hover:bg-blue-700"
                  }`}
                >
                  {t.chooseABtn}
                </button>
                <button
                  type="button"
                  disabled={submitting || pendingGuard !== null}
                  onClick={() => handleChooseCardClick("B")}
                  className={`rounded-xl px-6 py-3.5 text-base font-bold transition-all duration-150 disabled:opacity-50 cursor-pointer ${
                    favoredSliderCard === "A"
                      ? "border border-red-200 bg-red-50/50 text-red-700/75 hover:bg-red-100/70 hover:text-red-800"
                      : "border border-red-600 bg-red-600 text-white shadow-xs ring-2 ring-red-600/20 hover:bg-red-700"
                  }`}
                >
                  {t.chooseBBtn}
                </button>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs text-center space-y-4">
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
                  className="rounded-xl bg-slate-900 px-6 py-3 text-sm font-bold text-white hover:bg-slate-800 cursor-pointer"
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
        </>
      )}
    </div>
  );
}

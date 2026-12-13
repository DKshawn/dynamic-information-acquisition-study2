"use client";

import React, { useEffect, useRef, useState } from "react";
import { EXPERIMENT_CONFIG } from "@/config/experiment";
import { formatMoney, Lang, TRANSLATIONS } from "@/lib/i18n";
import { createTrialEventRecorder } from "@/lib/trial-events";
import {
  BeliefIncentiveArm,
  CardOption,
  ClientTrial,
  CommittedRevision,
  ObservedSignalEvent,
  SliderLogEvent,
} from "@/types/experiment";

export type TourTarget = "prior" | "payoff" | "mode" | "signals" | "forecast" | "choice" | "feedback";

interface DemoRound {
  winner: CardOption;
  focus?: TourTarget;
  guided: boolean;
  onStart: () => void;
  onResult: () => void;
  onReplay: () => void;
}

// A demo has no participant identity. Only the study path records events or saves a choice.
type TrialRunnerProps = {
  lang: Lang;
  beliefIncentiveArm: BeliefIncentiveArm;
  trial: ClientTrial;
  totalInBlock: number;
  onTrialFinished: () => void;
} & (
  | { participantId: string; demo?: never }
  | { participantId?: never; demo: DemoRound }
);

interface FeedbackState {
  trueState: CardOption;
  chosenCard: CardOption;
  isCorrect: boolean;
  choiceNetPayoff: number;
  signalsCount: number;
}

export default function TrialRunner({
  lang,
  participantId,
  beliefIncentiveArm,
  trial,
  totalInBlock,
  onTrialFinished,
  demo,
}: TrialRunnerProps) {
  const { trial: t, instructions: guide } = TRANSLATIONS[lang];
  const isDemo = !!demo;
  const focus = demo?.focus;
  const freezeIllustration = demo?.guided && focus !== "signals";
  const [hasStarted, setHasStarted] = useState(demo?.guided ?? false);
  const [sliderPercent, setSliderPercent] = useState(Math.round(trial.priorB * 100));
  const [signalsObserved, setSignalsObserved] = useState<ObservedSignalEvent[]>([]);
  const [nextSignalProgressPct, setNextSignalProgressPct] = useState(0);
  const [nextSignalRemainingSec, setNextSignalRemainingSec] = useState(
    ((trial.refreshIntervalMs ?? 1000) / 1000).toFixed(1)
  );
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<FeedbackState | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  // While dragging, only the preview changes. The previous report stays in effect.
  const [draftPercent, setDraftPercent] = useState<number | null>(null);

  const trialStartPerfRef = useRef<number>(0);
  const signalsObservedRef = useRef<ObservedSignalEvent[]>([]);
  const sliderEventsRef = useRef<SliderLogEvent[]>([]);
  const committedRevisionsRef = useRef<CommittedRevision[]>([]);
  const lastCommittedRef = useRef<number>(trial.priorB);
  const hasEndedRef = useRef<boolean>(false);
  const decisionActiveTimeRef = useRef<number | null>(null);
  const trialEventsRef = useRef<ReturnType<typeof createTrialEventRecorder> | null>(null);

  const getActiveElapsedMs = (at = performance.now()) =>
    Math.max(0, Math.round(at - trialStartPerfRef.current));

  // Reset per-round state whenever `trial` changes
  useEffect(() => {
    if (isDemo) return;
    trialStartPerfRef.current = 0;
    hasEndedRef.current = false;
    decisionActiveTimeRef.current = null;
    trialEventsRef.current = null;
    signalsObservedRef.current = [];
    sliderEventsRef.current = [];
    committedRevisionsRef.current = [];
    lastCommittedRef.current = trial.priorB;
    setDraftPercent(null);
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
  }, [trial, isDemo]);

  useEffect(() => {
    if (isDemo) return;

    const onVisibility = () => {
      trialEventsRef.current?.record(
        document.hidden ? "visibility_hidden" : "visibility_visible"
      );
    };
    const onBlur = () => trialEventsRef.current?.record("window_blur");
    const onFocus = () => trialEventsRef.current?.record("window_focus");
    const onPageHide = (event: PageTransitionEvent) => {
      trialEventsRef.current?.record("page_hide", { pagePersisted: event.persisted });
    };

    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("blur", onBlur);
    window.addEventListener("focus", onFocus);
    window.addEventListener("pagehide", onPageHide);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("blur", onBlur);
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("pagehide", onPageHide);
    };
  }, [isDemo]);

  // Start automatic signal timer & smooth countdown bar ONLY after Start Round is clicked
  useEffect(() => {
    if (!hasStarted || freezeIllustration || feedback) return;
    if (trial.supplyMode === "self_paced" || !trial.refreshIntervalMs) {
      return;
    }

    const intervalMs = trial.refreshIntervalMs;
    // The illustrated board moves only on the signal tip. A full demo uses Start Round.
    if (demo?.guided) {
      trialStartPerfRef.current = performance.now() - signalsObservedRef.current.length * intervalMs;
    }
    const pollerId = window.setInterval(() => {
      if (hasEndedRef.current) return;
      const currentCount = signalsObservedRef.current.length;
      if (currentCount >= trial.signals.length) {
        setNextSignalProgressPct(100);
        setNextSignalRemainingSec("0.0");
        window.clearInterval(pollerId);
        return;
      }

      const activeMs = Math.max(0, performance.now() - trialStartPerfRef.current);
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
  }, [hasStarted, trial, freezeIllustration, demo?.guided, feedback]);

  const handleStartRound = () => {
    if (trialEventsRef.current || hasStarted) return;
    const startedAt = performance.now();
    trialStartPerfRef.current = startedAt;
    if (demo) {
      setHasStarted(true);
      demo.onStart();
      return;
    }
    trialEventsRef.current = createTrialEventRecorder(
      { participantId, trialIndex: trial.trialIndex, isPractice: trial.isPractice },
      startedAt,
      (at) => ({
        activeTimeMs: decisionActiveTimeRef.current ?? getActiveElapsedMs(at),
        signalStep: signalsObservedRef.current.length,
      })
    );
    setHasStarted(true);
  };

  const handleDrawSelfPacedSignal = () => {
    if (freezeIllustration || !hasStarted || hasEndedRef.current || feedback) return;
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
    if (isDemo || !hasStarted || hasEndedRef.current) return;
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

  const submitFinalDecision = async (chosenCard: CardOption) => {
    if (!hasStarted || hasEndedRef.current || submitting || (focus && focus !== "choice")) return;

    if (demo) {
      hasEndedRef.current = true;
      const count = signalsObservedRef.current.length;
      const isCorrect = chosenCard === demo.winner;
      const amount = EXPERIMENT_CONFIG.choiceTrialBudget +
        (isCorrect ? trial.stakeAmount : 0) - count * trial.costPerSignal;
      setDraftPercent(null);
      setFeedback({
        trueState: demo.winner,
        chosenCard,
        isCorrect,
        choiceNetPayoff: Number(amount.toFixed(2)),
        signalsCount: count,
      });
      demo.onResult();
      return;
    }

    // Both choices stop on the first click, independently of the slider.
    const clickedAt = performance.now();
    const stoppingTimeMs = Math.max(1, getActiveElapsedMs(clickedAt));
    const trialEvents = trialEventsRef.current;
    trialEvents?.record("choice_click", { card: chosenCard }, clickedAt);
    hasEndedRef.current = true;
    decisionActiveTimeRef.current = stoppingTimeMs;
    setSubmitting(true);
    setErrorMsg(null);
    setDraftPercent(null);

    try {
      const res = await fetch("/api/trial/save", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          participantId,
          attemptId: trialEvents?.attemptId,
          trialIndex: trial.trialIndex,
          isPractice: trial.isPractice,
          signalsObserved: signalsObservedRef.current,
          sliderEvents: sliderEventsRef.current,
          committedRevisions: committedRevisionsRef.current,
          finalReport: lastCommittedRef.current,
          stoppingTimeMs,
          chosenCard,
          // Keep compatibility with the earlier confirmation-based records.
          mismatchGuardCount: 0,
          mismatchConfirmed: false,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to save trial");
      }

      trialEvents?.record("trial_saved", { card: chosenCard });
      trialEventsRef.current = null;
      setFeedback({
        trueState: data.trueState,
        chosenCard,
        isCorrect: data.isCorrect,
        choiceNetPayoff: data.choiceNetPayoff,
        signalsCount: signalsObservedRef.current.length,
      });
    } catch (err) {
      trialEvents?.record("save_failed", { card: chosenCard });
      decisionActiveTimeRef.current = null;
      hasEndedRef.current = false;
      setErrorMsg(
        err instanceof Error ? err.message : "Network error while saving trial."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const countA = signalsObserved.filter((s) => s.signal === "A").length;
  const countB = signalsObserved.filter((s) => s.signal === "B").length;
  const priorAPct = Math.round((1 - trial.priorB) * 100);
  const priorBPct = Math.round(trial.priorB * 100);
  const displayPercent = draftPercent ?? sliderPercent;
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

  const allSignalsArrived = signalsObserved.length >= trial.signals.length;

  return (
    <div className="trial-board mx-auto max-w-4xl tabular-nums">
      {/* Compact Top Bar: Round Progress + Speed on Left, Quiet Constant Rules on Right */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 shadow-2xs">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wide ${
              trial.isPractice
                ? "bg-amber-100 text-amber-900"
                : "bg-slate-900 text-white"
            }`}
          >
            {demo ? guide.demo : (trial.isPractice
              ? t.practiceBadge(trial.trialIndex, totalInBlock)
              : t.mainBadge(trial.trialIndex, totalInBlock))}
          </span>
          <span data-tour="mode"
            className={`rounded-full px-3 py-1 text-xs font-bold ${supplyBadgeClass}`}
          >
            {supplyModeLabel}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
            {t.accuracyQuietBadge(Math.round(trial.signalDiagnosticity * 100))}
          </span>
          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
            {beliefIncentiveArm === "incentivized"
              ? t.beliefBonusInc
              : t.beliefBonusFlat(
                  formatMoney(EXPERIMENT_CONFIG.noIncentiveFlatBonus, lang)
                )}
          </span>
        </div>
      </div>

      <div className="grid gap-[var(--trial-gap)] md:grid-cols-2">
        <section data-tour="prior" className="trial-panel flex flex-col justify-between">
          <h3 className="trial-label">{t.priorTitle}</h3>
          <div className="my-1.5 flex justify-between">
            <div className="text-blue-800">
              <span className="text-sm font-semibold">{t.cardA}</span>
              <div className="text-2xl font-bold leading-tight">{priorAPct}%</div>
            </div>
            <div className="text-right text-red-800">
              <span className="text-sm font-semibold">{t.cardB}</span>
              <div className="text-2xl font-bold leading-tight">{priorBPct}%</div>
            </div>
          </div>
          <div className="flex h-2.5 overflow-hidden rounded-full" aria-hidden="true">
            <div className="bg-blue-600" style={{ width: `${priorAPct}%` }} />
            <div className="bg-red-600" style={{ width: `${priorBPct}%` }} />
          </div>
        </section>

        <section data-tour="payoff" className="trial-panel">
          <div className="flex items-center justify-between gap-2">
            <h3 className="trial-label">{t.payoffTitle}</h3>
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
              {trial.stakeLevel === "high"
                ? t.stakeBadgeHigh(formatMoney(trial.stakeAmount, lang))
                : t.stakeBadgeLow(formatMoney(trial.stakeAmount, lang))}
            </span>
          </div>
          <div className="my-2 grid grid-cols-2 gap-2">
            <div className="flex items-center justify-between gap-1 rounded-lg bg-emerald-50 px-3 py-2 text-emerald-900">
              <span className="text-xs font-semibold">{t.ifRight}</span>
              <strong className="text-xl">{formatMoney(netWinPayoff, lang)}</strong>
            </div>
            <div className="flex items-center justify-between gap-1 rounded-lg bg-slate-100 px-3 py-2 text-slate-800">
              <span className="text-xs font-semibold">{t.ifWrong}</span>
              <strong className="text-xl">{formatMoney(netLossPayoff, lang)}</strong>
            </div>
          </div>
          <p className="text-[13px] leading-5 text-slate-600">
            {t.feeSubline(formatMoney(trial.costPerSignal, lang), signalsObserved.length, trial.signals.length)}
          </p>
        </section>
      </div>

      {/* Per-Round Ready Gate (Shown before participant starts the signal timer) */}
      {!hasStarted && !feedback ? (
        <div className="rounded-2xl border border-slate-200 bg-white px-6 py-8 text-center shadow-xs space-y-4">
          <div className="mx-auto inline-flex items-center gap-2 rounded-full bg-slate-100 px-3.5 py-1 text-xs font-bold text-slate-700">
            <span>{supplyModeLabel}</span>
          </div>
          <h3 className="text-lg font-extrabold text-slate-900">
            {t.readyGateTitle}
          </h3>
          <p className="mx-auto max-w-lg text-sm leading-relaxed text-slate-600">
            {t.readyGateSub}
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
          <section data-tour="signals" className="trial-panel" aria-label={t.signalHistory} inert={!!focus && focus !== "signals"}>
            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
              <div className="flex items-center gap-2 text-blue-800">
                <span className="text-sm font-semibold">③ {t.signalsForA}</span>
                <strong className="text-2xl">{countA}</strong>
              </div>

              <div className="flex h-11 w-60 max-w-[32vw] items-center justify-center text-center">
                {feedback ? null : allSignalsArrived ? (
                  <span className="text-sm font-semibold text-slate-700">{t.maxSignalsReached}</span>
                ) : trial.supplyMode === "self_paced" ? (
                  <button
                    type="button"
                    onClick={handleDrawSelfPacedSignal}
                    disabled={submitting}
                    className="h-full w-full cursor-pointer rounded-xl border border-indigo-300 bg-indigo-50 text-sm font-bold text-indigo-900 hover:bg-indigo-100 disabled:opacity-50"
                  >
                    {t.drawNextSignal(formatMoney(trial.costPerSignal, lang))}
                  </button>
                ) : (
                  <div className="w-full px-2">
                    <div className="text-[13px] font-semibold text-slate-700">
                      {t.nextSignalIn(nextSignalRemainingSec)}
                    </div>
                    <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-200">
                      <div
                        className="h-full rounded-full bg-slate-700"
                        style={{ width: `${nextSignalProgressPct}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-end gap-2 text-red-800">
                <strong className="text-2xl">{countB}</strong>
                <span className="text-sm font-semibold">{t.signalsForB}</span>
              </div>
            </div>

            {/* Reserve every position, including the status line, from the first frame. */}
            <ol className="signal-grid" aria-label={t.signalHistory}>
              {Array.from({ length: trial.signals.length }, (_, i) => {
                const event = signalsObserved[i];
                const latest = !feedback && i === signalsObserved.length - 1;
                return (
                  <li
                    key={i}
                    aria-hidden={!event}
                    aria-current={latest ? "step" : undefined}
                    className={!event
                      ? "border-slate-200 bg-slate-50 text-slate-400"
                      : event.signal === "A"
                        ? "border-blue-200 bg-blue-50 text-blue-800"
                        : "border-red-200 bg-red-50 text-red-800"}
                  >
                    <span className="text-[11px]">#{i + 1}</span>
                    <strong>{event?.signal}</strong>
                  </li>
                );
              })}
            </ol>
            <p className="mt-2 text-center text-[13px] leading-5 text-slate-600">
              {feedback ? t.signalHistory : allSignalsArrived
                ? t.allSignalsDoneBanner(trial.signals.length)
                : signalsObserved.length === 0 ? t.zeroSignals : t.signalOrder}
            </p>
          </section>

          {!feedback ? (
            <section className="trial-panel">
              <div data-tour="forecast" inert={!!focus && focus !== "forecast"}>
                <div className="grid grid-cols-[1fr_2.5fr_1fr] items-center gap-2">
                  <div className="text-blue-800">
                    <div className="text-[13px] font-semibold">{t.cardAChance}</div>
                    <div className="text-2xl font-bold leading-tight">{100 - displayPercent}%</div>
                  </div>
                  <div className="text-center">
                    <h3 className="text-sm font-bold text-slate-900">④ {t.reportTitle}</h3>
                    <p className="text-[13px] leading-5 text-slate-600">
                      {draftPercent === null ? t.reportSub : t.effectiveReport(100 - sliderPercent, sliderPercent)}
                    </p>
                  </div>
                  <div className="text-right text-red-800">
                    <div className="text-[13px] font-semibold">{t.cardBChance}</div>
                    <div className="text-2xl font-bold leading-tight">{displayPercent}%</div>
                  </div>
                </div>

                <div className="forecast-scale">
                  <div className="forecast-positions h-5">
                    <span className="forecast-start text-xs text-slate-600" style={{ left: `${priorBPct}%` }}>
                      {t.priorMarkerLabel}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={1}
                    aria-label={t.reportTitle}
                    aria-valuetext={`${t.cardA} ${100 - displayPercent}%, ${t.cardB} ${displayPercent}%`}
                    value={displayPercent}
                    disabled={submitting}
                    onKeyDown={(e) => { if (e.key !== "Tab") e.preventDefault(); }}
                    onPointerDown={(e) => {
                      if (!e.isPrimary || e.button !== 0) return;
                      e.currentTarget.setPointerCapture(e.pointerId);
                      logSliderEvent("drag_start", sliderPercent);
                      setDraftPercent(sliderPercent);
                    }}
                    onChange={(e) => {
                      const value = Number(e.currentTarget.value);
                      setDraftPercent(value);
                      logSliderEvent("move", value);
                    }}
                    onPointerUp={(e) => {
                      if (!e.isPrimary || e.button !== 0) return;
                      const value = Number(e.currentTarget.value);
                      logSliderEvent("commit", value);
                      setSliderPercent(value);
                      setDraftPercent(null);
                    }}
                    onPointerCancel={() => setDraftPercent(null)}
                    onLostPointerCapture={() => setDraftPercent(null)}
                    className="belief-slider block"
                  />
                  <div className="forecast-positions h-6 text-xs font-semibold text-slate-600">
                    {[t.tick100A, t.tick75A, t.tick50, t.tick75B, t.tick100B].map((label, i) => (
                      <span className="forecast-tick" key={i} style={{ left: `${i * 25}%` }}>
                        {label}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div data-tour="choice" className="mt-3 grid grid-cols-2 gap-5" inert={!!focus && focus !== "choice"}>
                {(["A", "B"] as const).map((card) => (
                  <button
                    key={card}
                    type="button"
                    disabled={submitting}
                    onClick={() => submitFinalDecision(card)}
                    className="h-12 cursor-pointer rounded-xl bg-slate-800 px-4 text-base font-bold text-white hover:bg-slate-900 disabled:opacity-60"
                  >
                    {card === "A" ? t.chooseABtn : t.chooseBBtn}
                  </button>
                ))}
              </div>
              {errorMsg && <p role="alert" className="mt-2 text-sm text-red-800">{errorMsg}</p>}
            </section>
          ) : (
            <div data-tour="feedback" className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs text-center space-y-4">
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
                {demo ? guide.demoNote : trial.isPractice && t.feedbackPracticeNote}
              </p>
              <div className={demo ? "flex flex-wrap items-center justify-center gap-3" : undefined}>
                {demo && (
                  <button type="button" onClick={demo.onReplay}
                    className="cursor-pointer rounded-xl border border-slate-300 px-5 py-3 text-sm font-bold text-slate-800 hover:bg-slate-50">
                    {guide.retryDemo}
                  </button>
                )}
                <button
                  type="button"
                  onClick={onTrialFinished}
                  className="rounded-xl bg-slate-900 px-6 py-3 text-sm font-bold text-white hover:bg-slate-800 cursor-pointer"
                >
                  {demo ? guide.toPay : trial.isPractice && trial.trialIndex === totalInBlock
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

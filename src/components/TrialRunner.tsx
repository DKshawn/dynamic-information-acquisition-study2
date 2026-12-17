"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { LoaderCircle } from "lucide-react";
import { studyCopy } from "@/lib/study-copy";
import { cached, journalKey, pendingKey, postJson, remember, type Pending } from "@/lib/client-session";
import { EXPERIMENT_CONFIG } from "@/config/experiment";
import { formatMoney, Lang, TRANSLATIONS } from "@/lib/i18n";
import SignalPanel from "./SignalPanel";
import { CardFace, DeckPips } from "./SignalSource";
import { useSignalBuffer } from "./useSignalBuffer";
import { choicePayoff } from "@/lib/choice";
import { createTrialEventRecorder } from "@/lib/trial-events";
import {
  BeliefIncentiveArm,
  CardOption,
  ClientTrial,
  CommittedRevision,
  ObservedSignalEvent,
  SliderLogEvent,
  SupplyMode, TrialEvent, TrialSubmissionPayload,
} from "@/types/experiment";

export type TourTarget =
  | "prior"
  | "prior-switch"
  | "payoff"
  | "mode"
  | "signals"
  | "signals-switch"
  | "forecast"
  | "forecast-bonus"
  | "choice";

const TOUR_ORDER: readonly TourTarget[] = [
  "prior",
  "prior-switch",
  "payoff",
  "mode",
  "signals",
  "signals-switch",
  "forecast",
  "forecast-bonus",
  "choice",
];

export interface QuizSnapshot {
  signals: ObservedSignalEvent[];
  sliderPercent: number;
}

interface DemoRound {
  exampleDraws?: CardOption[];
  winner: CardOption;
  focus?: TourTarget;
  guided: boolean;
  hideNextButton?: boolean;
  onStart: () => void;
  onResult: () => void;
  onReplay: () => void;
  onChangePriorB?: (priorB: 0.2 | 0.5 | 0.8) => void;
  onChangeMode?: (mode: SupplyMode) => void;
}

export function PriorBox({
  lang,
  priorBPct,
  showNumberPrefix = true,
}: {
  lang: Lang;
  priorBPct: number;
  showNumberPrefix?: boolean;
}) {
  const t = TRANSLATIONS[lang].trial;
  const priorAPct = 100 - priorBPct;
  const priorACount = Math.round(priorAPct / 10);
  return (
    <section data-tour="prior" className="trial-panel flex flex-col justify-between">
      <h3 className="trial-label">{showNumberPrefix && "① "}{t.priorTitle}</h3>
      <div className="my-1 flex items-baseline justify-between">
        <div className="flex items-baseline gap-2 text-blue-800">
          <span className="text-base font-semibold">{t.cardA}</span>
          <span className="text-2xl font-bold leading-tight">{priorAPct}%</span>
        </div>
        <div className="flex items-baseline gap-2 text-right text-red-800">
          <span className="text-2xl font-bold leading-tight">{priorBPct}%</span>
          <span className="text-base font-semibold">{t.cardB}</span>
        </div>
      </div>
      <DeckPips countA={priorACount} className="my-1.5" />
      <div className="flex h-2.5 overflow-hidden rounded-full" aria-hidden="true">
        <div className="bg-blue-600" style={{ width: `${priorAPct}%` }} />
        <div className="bg-red-600" style={{ width: `${priorBPct}%` }} />
      </div>
    </section>
  );
}

export function BeliefBonusCard({
  lang,
  beliefIncentiveArm,
  inert,
  className = "",
}: {
  lang: Lang;
  beliefIncentiveArm: BeliefIncentiveArm;
  inert?: boolean;
  className?: string;
}) {
  const t = TRANSLATIONS[lang].trial;
  return (
    <aside
      data-tour="forecast-bonus"
      data-tour-rail="forecast"
      inert={inert}
      className={`rounded-xl border border-indigo-200/90 bg-indigo-50/60 p-2.5 text-left shadow-2xs ${className}`}
    >
      <div className="text-xs font-extrabold text-indigo-950">{t.barRailTitle}</div>
      <p className="mt-1 text-[11px] font-semibold leading-4 text-indigo-900">
        {beliefIncentiveArm === "incentivized"
          ? t.barRailIncHint(formatMoney(EXPERIMENT_CONFIG.beliefBonusAmount, lang))
          : t.barRailFlatHint(formatMoney(EXPERIMENT_CONFIG.noIncentiveFlatBonus, lang))}
      </p>
    </aside>
  );
}

export function ChoiceButtons({
  lang,
  disabled = false,
  inert = false,
  onChoose,
}: {
  lang: Lang;
  disabled?: boolean;
  inert?: boolean;
  onChoose?: (card: CardOption) => void;
}) {
  const t = TRANSLATIONS[lang].trial;
  return (
    <div data-tour="choice" className="mt-3.5 grid grid-cols-2 gap-5" inert={inert}>
      {(["A", "B"] as const).map((card) => (
        <button
          key={card}
          type="button"
          disabled={disabled}
          onClick={() => onChoose?.(card)}
          className={`h-13 cursor-pointer rounded-xl px-5 text-lg font-bold text-white shadow-xs transition disabled:opacity-60 ${
            card === "A"
              ? "bg-blue-600 hover:bg-blue-700"
              : "bg-red-600 hover:bg-red-700"
          }`}
        >
          {card === "A" ? t.chooseABtn : t.chooseBBtn}
        </button>
      ))}
    </div>
  );
}

export function PayoffBox({
  lang,
  winPayoff,
  lossPayoff,
  showNumberPrefix = true,
}: {
  lang: Lang;
  winPayoff: number;
  lossPayoff: number;
  showNumberPrefix?: boolean;
}) {
  const t = TRANSLATIONS[lang].trial;
  return (
    <section data-tour="payoff" className="trial-panel">
      <h3 className="trial-label">
        {showNumberPrefix && "② "}
        {t.payoffTitle}
      </h3>
      <div className="my-2 grid grid-cols-2 gap-2.5">
        <div className="flex items-center justify-between gap-1 rounded-lg bg-emerald-50 px-3.5 py-2.5 text-emerald-900">
          <span className="text-sm font-semibold">{t.ifRight}</span>
          <strong className="text-2xl">{formatMoney(winPayoff, lang)}</strong>
        </div>
        <div className="flex items-center justify-between gap-1 rounded-lg bg-slate-100 px-3.5 py-2.5 text-slate-800">
          <span className="text-sm font-semibold">{t.ifWrong}</span>
          <strong className="text-2xl">{formatMoney(lossPayoff, lang)}</strong>
        </div>
      </div>
      <p className="text-sm leading-5 text-slate-600">{t.discountNote}</p>
    </section>
  );
}

export function ProbabilityBar({
  lang,
  displayPercent,
  priorBPct,
  disabled = false,
  showNumberPrefix = true,
  inert = false,
  readOnly = false,
  onSelectPercent,
}: {
  lang: Lang;
  displayPercent: number;
  priorBPct: number;
  disabled?: boolean;
  showNumberPrefix?: boolean;
  inert?: boolean;
  readOnly?: boolean;
  onSelectPercent: (value: number) => void;
}) {
  const t = TRANSLATIONS[lang].trial;
  const trackRef = useRef<HTMLDivElement>(null);

  return (
    <div data-tour="forecast" inert={inert}>
      <div className="grid grid-cols-[1fr_2.5fr_1fr] items-center gap-2">
        <div className="text-blue-800">
          <div className="text-sm sm:text-[15px] font-semibold">{t.cardAChance}</div>
          <div className="text-3xl font-bold leading-tight">{100 - displayPercent}%</div>
        </div>
        <div className="text-center">
          <h3 className="text-base font-bold text-slate-900">
            {showNumberPrefix && "④ "}
            {t.reportTitle}
          </h3>
          {!readOnly && <p className="text-sm leading-5 text-slate-600">{t.reportSub}</p>}
        </div>
        <div className="text-right text-red-800">
          <div className="text-sm sm:text-[15px] font-semibold">{t.cardBChance}</div>
          <div className="text-3xl font-bold leading-tight">{displayPercent}%</div>
        </div>
      </div>

      <div className="forecast-scale">
        <div className="forecast-positions h-6">
          <span
            className="forecast-start text-xs sm:text-[13px] font-medium text-slate-600"
            style={{ left: `${priorBPct}%` }}
          >
            {t.priorMarkerLabel}
          </span>
        </div>
        <div
          ref={trackRef}
          role="slider"
          tabIndex={disabled ? -1 : 0}
          aria-label={t.reportTitle}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={displayPercent}
          aria-valuetext={`${t.cardA} ${100 - displayPercent}%, ${t.cardB} ${displayPercent}%`}
          aria-disabled={disabled || undefined}
          onKeyDown={(e) => {
            if (e.key !== "Tab") e.preventDefault();
          }}
          onDragStart={(e) => e.preventDefault()}
          onPointerDown={(e) => {
            if (disabled || !e.isPrimary || (e.pointerType === "mouse" && e.button !== 0)) return;
            const track = trackRef.current;
            if (!track) return;
            const rect = track.getBoundingClientRect();
            const halfThumb = 19; // matches 38px thumb in .forecast-scale
            const usable = rect.width - halfThumb * 2;
            const ratio = usable > 0 ? (e.clientX - (rect.left + halfThumb)) / usable : 0.5;
            const value = Math.round(Math.max(0, Math.min(1, ratio)) * 100);
            onSelectPercent(value);
          }}
          className={`relative flex h-11 w-full select-none items-center touch-manipulation ${
            disabled ? "cursor-not-allowed opacity-60" : "cursor-pointer"
          }`}
        >
          <div
            aria-hidden="true"
            className="h-[22px] w-full rounded-full"
            style={{
              background: "linear-gradient(90deg, #2563eb 0%, #94a3b8 50%, #dc2626 100%)",
              boxShadow: "inset 0 1px 3px rgba(15, 23, 42, 0.22)",
            }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0"
            style={{ left: "19px", right: "19px" }}
          >
            <div
              className="absolute top-1/2 size-[38px] -translate-x-1/2 -translate-y-1/2 rounded-full border-4 border-slate-900 bg-white shadow-[0_3px_8px_rgba(15,23,42,0.3)] transition-[left] duration-100 ease-out"
              style={{ left: `${displayPercent}%` }}
            />
          </div>
        </div>
        <div className="forecast-positions h-7 text-xs sm:text-[13px] font-semibold text-slate-600">
          {[t.tick100A, t.tick75A, t.tick50, t.tick75B, t.tick100B].map((label, i) => (
            <span className="forecast-tick" key={i} style={{ left: `${i * 25}%` }}>
              {label}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

// Only a study round has a participant ID. Tour and preview rounds run entirely in memory.
export type ScheduledRound = { trial: ClientTrial } & (
  | { participantId: string; previewWinner?: never }
  | { participantId?: never; previewWinner: CardOption }
);

type TrialRunnerProps = {
  lang: Lang;
  beliefIncentiveArm: BeliefIncentiveArm;
  totalInBlock: number;
  practiceOverview?: string;
  onTrialFinished: (next?: ClientTrial | null) => void;
} & (
  | (ScheduledRound & { demo?: never; snapshot?: never })
  | { trial: ClientTrial; participantId?: never; previewWinner?: never; demo: DemoRound; snapshot?: never }
  | { trial: ClientTrial; participantId?: never; previewWinner?: never; demo?: never; snapshot: QuizSnapshot }
);

type Checkpoint = Pick<TrialSubmissionPayload, "signalsObserved" | "committedRevisions" | "sliderEvents" | "finalReport"> & {
  active: number; elapsed: number; recordedAt: number; tick: number; paused: boolean;
};
function fits() {
  return window.innerHeight >= 560 && window.innerWidth >= 768;
}

interface FeedbackState {
  nextTrial?: ClientTrial | null;
  trueState: CardOption;
  chosenCard: CardOption;
  isCorrect: boolean;
  choiceNetPayoff: number;
}

export function SavingChoice({ lang }: { lang: Lang }) {
  const copy = studyCopy[lang];
  return (
    <div lang={lang} className="fixed inset-0 z-50 grid place-items-center bg-slate-100 px-5 text-center">
      <section role="status" className="rounded-2xl border border-slate-200 bg-white px-7 py-6 shadow-sm">
        <h3 className="flex items-center justify-center gap-2 text-lg font-semibold text-slate-900">
          <LoaderCircle aria-hidden="true" className="size-5 text-indigo-600 motion-safe:animate-spin" />
          {copy.saving}
        </h3>
        <p className="mt-2 text-sm leading-6 text-slate-600">{copy.savingHint}</p>
      </section>
    </div>
  );
}

export default function TrialRunner({
  lang,
  participantId,
  beliefIncentiveArm,
  trial,
  totalInBlock,
  practiceOverview,
  onTrialFinished,
  demo,
  previewWinner,
  snapshot,
}: TrialRunnerProps) {
  const copy = studyCopy[lang];
  const key = participantId ? journalKey(participantId, trial) : "";
  const [restore] = useState(() => key ? cached<Checkpoint>(key) : undefined);
  const [pending] = useState(() => participantId ? cached<Pending>(pendingKey(participantId)) : undefined);
  const locked = useRef<TrialSubmissionPayload | undefined>(pending?.body);
  const [conflict, setConflict] = useState(false);
  const [canFit, setCanFit] = useState(true);
  const [paused, setPaused] = useState(false);
  const pausedAt = useRef<number | null>(null);
  const excluded = useRef(0);
  const { trial: t, instructions: guide } = TRANSLATIONS[lang];
  const localWinner = demo?.winner ?? previewWinner;
  const simulated = localWinner !== undefined || Boolean(snapshot);
  const hasRail = Boolean(demo);
  const railGrid = hasRail ? "grid grid-cols-1 gap-3 md:grid-cols-[140px_minmax(0,1fr)]" : "";
  const railMainCol = hasRail ? "md:col-start-2 " : "";
  const focus = demo?.focus;
  const tourIdx = focus ? TOUR_ORDER.indexOf(focus) : -1;
  const showPriorSwitch = !demo?.guided || tourIdx >= 1;
  const showSignalsSwitch = !demo?.guided || tourIdx >= 5;
  const showForecastBonus = !demo?.guided || tourIdx >= 7;
  const showChoiceBonus = !demo?.guided || tourIdx >= 8;
  const freezeIllustration = Boolean(snapshot) || (demo?.guided && focus !== "signals" && focus !== "signals-switch");
  const [hasStarted, setHasStarted] = useState(Boolean(demo) || Boolean(snapshot));
  const [sliderPercent, setSliderPercent] = useState(snapshot ? snapshot.sliderPercent : Math.round(trial.priorB * 100));
  const [observations, setSignalsObserved] = useState<ObservedSignalEvent[]>(snapshot ? snapshot.signals : []);
  // This frozen illustration never enters the timer, event log or payout submission.
  const signalsObserved = demo?.exampleDraws?.map((signal, i) => ({
    signal, step: i + 1, arrivedAtMs: 0,
  })) ?? observations;
  const [nextSignalProgressPct, setNextSignalProgressPct] = useState(0);
  const [nextSignalRemainingSec, setNextSignalRemainingSec] = useState(
    ((trial.refreshIntervalMs ?? 1000) / 1000).toFixed(1)
  );
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<FeedbackState | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const trialStartPerfRef = useRef<number>(0);
  const signalsObservedRef = useRef<ObservedSignalEvent[]>([]);
  const sliderEventsRef = useRef<SliderLogEvent[]>([]);
  const committedRevisionsRef = useRef<CommittedRevision[]>([]);
  const lastCommittedRef = useRef<number>(trial.priorB);
  const hasEndedRef = useRef<boolean>(false);
  const decisionActiveTimeRef = useRef<number | null>(null);
  const trialEventsRef = useRef<ReturnType<typeof createTrialEventRecorder> | null>(null);

  const getActiveElapsedMs = (at = performance.now()) =>
    Math.max(0, Math.round((pausedAt.current ?? at) - trialStartPerfRef.current - excluded.current));

  const buffer = useSignalBuffer(trial, participantId, signalsObserved.length, !!feedback || !!locked.current,
    restore?.signalsObserved.map(s => s.signal));
  const buffering = !simulated && signalsObserved.length >= buffer.length;
  const lastTickRef = useRef(0);

  // Both supply modes share the same observed prefix, timestamps and payout count.
  const revealSignal = useCallback((arrivedAtMs: number) => {
    const current = signalsObservedRef.current;
    let signal = buffer[current.length];
    if (localWinner) {
      signal = Math.random() < trial.signalDiagnosticity
        ? localWinner : localWinner === "A" ? "B" : "A";
    }
    if (!signal) return false;
    const updated = [...current, { step: current.length + 1, signal, arrivedAtMs }];
    signalsObservedRef.current = updated;
    setSignalsObserved(updated);
    trialEventsRef.current?.record("signal_shown", { signal }, trialStartPerfRef.current + excluded.current + arrivedAtMs);
    return true;
  }, [buffer, localWinner, trial.signalDiagnosticity]);

  useEffect(() => {
    if (demo || snapshot) return;
    window.scrollTo(0, 0);
    const sync = () => {
      const fit = fits();
      setCanFit(fit);
      if (hasEndedRef.current || !hasStarted) return;
      const at = performance.now();
      if (!fit || document.hidden) {
        if (pausedAt.current !== null) return;
        pausedAt.current = at;
        setPaused(true);
        trialEventsRef.current?.record("pause_start", {}, at);
      } else if (pausedAt.current !== null) {
        excluded.current += at - pausedAt.current;
        pausedAt.current = null;
        setPaused(false);
        trialEventsRef.current?.record("pause_end", {}, at);
      }
    };
    const visibility = () => {
      sync();
      trialEventsRef.current?.record(document.hidden ? "visibility_hidden" : "visibility_visible");
    };
    const resize = () => {
      sync();
      trialEventsRef.current?.record("viewport_change");
    };
    const blur = () => trialEventsRef.current?.record("window_blur");
    const focusWindow = () => trialEventsRef.current?.record("window_focus");
    const hide = (e: PageTransitionEvent) => {
      trialEventsRef.current?.record("page_hide", { pagePersisted: e.persisted });
    };
    sync();
    document.addEventListener("visibilitychange", visibility);
    window.addEventListener("resize", resize);
    window.addEventListener("blur", blur);
    window.addEventListener("focus", focusWindow);
    window.addEventListener("pagehide", hide);
    window.addEventListener("pageshow", sync);
    return () => {
      document.removeEventListener("visibilitychange", visibility);
      window.removeEventListener("resize", resize);
      window.removeEventListener("blur", blur);
      window.removeEventListener("focus", focusWindow);
      window.removeEventListener("pagehide", hide);
      window.removeEventListener("pageshow", sync);
    };
  }, [!!demo, !!snapshot, hasStarted]);

  useEffect(() => {
    if (hasStarted && buffer.length) trialEventsRef.current?.record("buffer_ready", { bufferThrough: buffer.length });
  }, [hasStarted, buffer.length]);

  const waiting = useRef(false);
  useEffect(() => {
    if (!hasStarted || feedback || hasEndedRef.current || waiting.current === buffering) return;
    waiting.current = buffering;
    trialEventsRef.current?.record(buffering ? "buffer_wait" : "buffer_end");
  }, [buffering, hasStarted, feedback]);

  // Start automatic signal timer & smooth countdown bar ONLY after Start Round is clicked
  useEffect(() => {
    if (!hasStarted || freezeIllustration || feedback) return;
    if (trial.supplyMode === "self_paced" || !trial.refreshIntervalMs) {
      return;
    }

    const intervalMs = trial.refreshIntervalMs;
    // Tour and demo rounds start active on mount without the ready-gate click.
    if (demo) {
      trialStartPerfRef.current = performance.now();
      lastTickRef.current = 0;
    }
    const pollerId = window.setInterval(() => {
      if (hasEndedRef.current || pausedAt.current !== null || document.hidden) return;
      const activeMs = getActiveElapsedMs();
      const prevTargetMs = lastTickRef.current;
      const nextTargetMs = prevTargetMs + intervalMs;

      if (activeMs >= nextTargetMs) {
        if (!revealSignal(Math.round(activeMs))) return;
        // Never release a burst of missed signals after suspension or a slow refill.
        lastTickRef.current = Math.max(nextTargetMs, activeMs - 50);
        setNextSignalProgressPct(0);
        setNextSignalRemainingSec((intervalMs / 1000).toFixed(1));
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
  }, [hasStarted, trial, freezeIllustration, demo?.guided, feedback, revealSignal]);

  const handleStartRound = () => {
    if (trialEventsRef.current || hasStarted || !fits() || document.hidden) return;
    const past = restore ? restore.elapsed + Math.max(0, Date.now() - restore.recordedAt) : 0;
    const startedAt = performance.now() - past;
    excluded.current = past - (restore?.active ?? 0);
    const checkpoint = pending?.body ?? restore;
    if (checkpoint) {
      signalsObservedRef.current = checkpoint.signalsObserved;
      sliderEventsRef.current = checkpoint.sliderEvents;
      committedRevisionsRef.current = checkpoint.committedRevisions;
      lastCommittedRef.current = checkpoint.finalReport;
      setSliderPercent(Math.round(checkpoint.finalReport * 100));
      setSignalsObserved(checkpoint.signalsObserved);
      lastTickRef.current = Math.max(restore?.tick ?? 0,
        checkpoint.signalsObserved.length * (trial.refreshIntervalMs ?? 0));
    }
    if (pending) {
      hasEndedRef.current = true;
      decisionActiveTimeRef.current = pending.body.stoppingTimeMs;
      setErrorMsg(copy.frozen);
    }
    trialStartPerfRef.current = startedAt;
    if (participantId === undefined) {
      setHasStarted(true);
      demo?.onStart();
      return;
    }
    trialEventsRef.current = createTrialEventRecorder(
      { participantId, trialIndex: trial.trialIndex, isPractice: trial.isPractice },
      startedAt,
      (at) => ({
        activeTimeMs: decisionActiveTimeRef.current ?? getActiveElapsedMs(at),
        signalStep: signalsObservedRef.current.length,
      }),
      key,
      (event: TrialEvent) => {
        if (event.eventType === "trial_saved") return remember(key);
        remember(key, {
          recordedAt: Date.now(), elapsed: event.elapsedTimeMs, active: event.activeTimeMs,
          signalsObserved: signalsObservedRef.current, sliderEvents: sliderEventsRef.current,
          committedRevisions: committedRevisionsRef.current, finalReport: lastCommittedRef.current,
          tick: lastTickRef.current, paused: pausedAt.current !== null,
        } satisfies Checkpoint);
      }
    );
    if (restore?.paused && !pending) trialEventsRef.current.record("pause_end");
    setHasStarted(true);
  };

  const handleDrawSelfPacedSignal = () => {
    if (pausedAt.current !== null || freezeIllustration || !hasStarted || hasEndedRef.current || feedback) return;
    revealSignal(getActiveElapsedMs());
  };

  const logSliderEvent = (
    eventType: SliderLogEvent["eventType"],
    percentVal: number
  ) => {
    if (simulated || pausedAt.current !== null || !hasStarted || hasEndedRef.current) return;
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
    trialEventsRef.current?.record("report_click", { reportB: prob }, trialStartPerfRef.current + excluded.current + tMs);
  };

  const saveDecision = async () => {
    const body = locked.current;
    if (!participantId || !body || submitting) return;
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await postJson("/api/trial/save", body);
      if (res.status === 409) {
        setConflict(true);
        setErrorMsg(copy.conflict);
        return;
      }
      if (!res.ok) throw Error();
      const data = await res.json();
      trialEventsRef.current?.record("trial_saved", { card: body.chosenCard });
      trialEventsRef.current = null;
      remember(pendingKey(participantId));
      setFeedback({
        trueState: data.trueState, chosenCard: data.chosenCard, isCorrect: data.isCorrect,
        choiceNetPayoff: data.choiceNetPayoff,
        nextTrial: data.nextTrial,
      });
    } catch {
      trialEventsRef.current?.record("save_failed", { card: body.chosenCard });
      setErrorMsg(copy.offline);
    } finally {
      setSubmitting(false);
    }
  };

  const submitFinalDecision = async (chosenCard: CardOption) => {
    if (pausedAt.current !== null || !hasStarted || hasEndedRef.current || submitting || (focus && focus !== "choice")) return;

    if (localWinner) {
      hasEndedRef.current = true;
      const count = signalsObservedRef.current.length;
      const isCorrect = chosenCard === localWinner;
      const amount = choicePayoff(trial, count, isCorrect);
      setFeedback({
        trueState: localWinner,
        chosenCard,
        isCorrect,
        choiceNetPayoff: amount,
      });
      demo?.onResult();
      return;
    }

    // Both choices stop on the first click, independently of the slider.
    const clickedAt = performance.now();
    const stoppingTimeMs = Math.max(1, getActiveElapsedMs(clickedAt));
    const trialEvents = trialEventsRef.current;
    if (!participantId || !trialEvents) return;
    hasEndedRef.current = true;
    decisionActiveTimeRef.current = stoppingTimeMs;
    const body: TrialSubmissionPayload = {
      participantId, attemptId: trialEvents.attemptId,
      trialIndex: trial.trialIndex, isPractice: trial.isPractice,
      signalsObserved: signalsObservedRef.current, sliderEvents: sliderEventsRef.current,
      committedRevisions: committedRevisionsRef.current, finalReport: lastCommittedRef.current,
      stoppingTimeMs, chosenCard, mismatchGuardCount: 0, mismatchConfirmed: false,
    };
    locked.current = body;
    remember(pendingKey(participantId), { trial, body });
    trialEvents.record("choice_click", { card: chosenCard }, clickedAt);
    await saveDecision();
  };

  const signalAccuracy = `${Math.round(trial.signalDiagnosticity * 100)}%`;
  const priorBPct = Math.round(trial.priorB * 100);
  const displayPercent = sliderPercent;
  const deckOptions: readonly (0.2 | 0.5 | 0.8)[] = [0.2, 0.5, 0.8];
  const modeOptions: readonly SupplyMode[] = ["fast", "slow", "self_paced"];
  const onChangePriorB = feedback ? undefined : demo?.onChangePriorB;
  const onChangeMode = feedback ? undefined : demo?.onChangeMode;
  const netWinPayoff = choicePayoff(trial, signalsObserved.length, true);
  const netLossPayoff = choicePayoff(trial, signalsObserved.length, false);

  const supplyModeLabel =
    trial.supplyMode === "fast"
      ? t.supplyFast
      : trial.supplyMode === "slow"
      ? t.supplySlow
      : t.supplySelfPaced;

  const railOptionClass = (isActive: boolean, interactive: boolean) =>
    `flex items-center ${interactive ? "justify-center" : "justify-between"} gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-bold transition ${
      isActive
        ? interactive
          ? "border-indigo-700 bg-indigo-700 text-white shadow-2xs"
          : "border-indigo-600 bg-indigo-50 text-indigo-950 ring-1 ring-indigo-500/70"
        : interactive
          ? "border-slate-200 bg-white text-slate-700 hover:border-indigo-300 hover:bg-indigo-50/60 cursor-pointer"
          : "border-slate-200/80 bg-white/70 text-slate-400"
    }`;

  return (
    <div className={`trial-board mx-auto tabular-nums ${hasRail ? "max-w-[1256px]" : "max-w-[1104px]"}`}>
      {submitting && hasStarted ? <SavingChoice lang={lang} /> :
        (paused || (!canFit && hasStarted && !feedback) || (errorMsg && hasStarted)) && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-slate-100 px-5 text-center">
          <section className="max-w-lg space-y-4 rounded-2xl border border-slate-200 bg-white p-7 shadow-sm">
            <h3 role="status" className="text-lg font-bold">
              {locked.current ? copy.frozen : !canFit ? copy.small : copy.paused}
            </h3>
            {errorMsg && errorMsg !== copy.frozen && <p role="alert">{errorMsg}</p>}
            {errorMsg && <button type="button" className="rounded-xl bg-indigo-700 px-5 py-3 font-bold text-white"
              onClick={() => {
                if (conflict && participantId) {
                  remember(pendingKey(participantId));
                  window.location.reload();
                } else void saveDecision();
              }}>{conflict ? copy.reload : copy.retry}</button>}
          </section>
        </div>
      )}
      {!snapshot && (
        <div className={railGrid}>
          <div className={`${railMainCol}flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 shadow-2xs`}>
            <span
              className={`rounded-full px-3.5 py-1 text-sm font-bold uppercase tracking-wide ${
                trial.isPractice
                  ? "bg-amber-100 text-amber-900"
                  : "bg-slate-900 text-white"
              }`}
            >
              {demo ? guide.demo : (trial.isPractice
                ? t.practiceBadge(trial.trialIndex, totalInBlock)
                : t.mainBadge(trial.trialIndex, totalInBlock))}
            </span>

            <span className="rounded-full bg-emerald-50 px-3 py-1 text-sm font-semibold text-emerald-900">
              {t.basePayBadge(formatMoney(EXPERIMENT_CONFIG.basePay, lang))}
            </span>
          </div>
        </div>
      )}

      {/* Row 1: Optional Left Deck Switcher Rail (Tour/Demo only) + Box ① & Box ② */}
      <div className={hasRail ? `${railGrid} md:items-center` : ""}>
        {hasRail && (
          <aside
            data-tour="prior-switch"
            data-tour-rail="prior"
            inert={!showPriorSwitch || (!!focus && focus !== "prior-switch")}
            aria-label={t.priorTitle}
            className={`flex flex-wrap gap-1.5 rounded-xl border border-slate-200/90 bg-white/90 p-2 shadow-2xs md:flex-col ${
              !showPriorSwitch ? "invisible pointer-events-none" : focus === "prior-switch" ? "relative z-1" : ""
            }`}
          >
            {!onChangePriorB && (
              <p className="w-full text-[11px] font-bold leading-tight text-slate-500">
                {t.railFixedHint}
              </p>
            )}
            {deckOptions.map((optPriorB) => {
              const optCountA = Math.round((1 - optPriorB) * 10);
              const isActive = Math.abs(trial.priorB - optPriorB) < 0.01;
              const cls = railOptionClass(isActive, Boolean(onChangePriorB));
              return onChangePriorB ? (
                <button
                  key={optPriorB}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => {
                    if (!isActive) onChangePriorB(optPriorB);
                  }}
                  className={cls}
                >
                  <span>{t.deckOption(optCountA)}</span>
                </button>
              ) : (
                <div key={optPriorB} className={cls}>
                  <span>{t.deckOption(optCountA)}</span>
                  {isActive && (
                    <span className="shrink-0 rounded bg-indigo-700 px-1 py-0.5 text-[10px] font-bold leading-none text-white">
                      {t.assignedTag}
                    </span>
                  )}
                </div>
              );
            })}
          </aside>
        )}

        <div className="grid gap-[var(--trial-gap)] md:grid-cols-2">
          <PriorBox
            lang={lang}
            priorBPct={priorBPct}
            showNumberPrefix={!demo?.guided}
          />

          <PayoffBox
            lang={lang}
            winPayoff={netWinPayoff}
            lossPayoff={netLossPayoff}
            showNumberPrefix={!demo?.guided}
          />
        </div>
      </div>

      {/* Per-Round Ready Gate (Shown before participant starts the signal timer) */}
      {!hasStarted && !feedback ? (
        <div className={railGrid}>
          <div className={`${railMainCol}rounded-2xl border border-slate-200 bg-white px-6 py-8 text-center shadow-xs space-y-4`}>
            {practiceOverview && (
              <p className="inline-block rounded-lg bg-amber-50 px-3.5 py-2 text-base font-semibold text-amber-900">
                {practiceOverview}
              </p>
            )}
            <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-base font-semibold text-slate-700">
              <span>{supplyModeLabel}</span>
              <span className="border-l border-slate-300 pl-3">{t.signalAccuracy} {signalAccuracy}</span>
            </div>
            <h3 className="text-xl font-extrabold text-slate-900">
              {t.readyGateTitle}
            </h3>
            <p className="mx-auto max-w-xl text-base leading-relaxed text-slate-600">
              {trial.isPractice ? guide.practiceReady : t.readyGateSub}
            </p>
            {!canFit && <p role="alert" className="font-semibold text-amber-900">{copy.small}</p>}
            <div className="pt-1">
              <button
                type="button"
                disabled={!canFit || (buffering && !pending)}
                onClick={handleStartRound}
                className="rounded-xl bg-slate-900 px-9 py-4 text-lg font-bold text-white shadow-xs hover:bg-slate-800 cursor-pointer"
              >
                {pending || restore ? copy.resume : buffering ? t.loadingSignals : t.startRoundBtn}
              </button>
            </div>
          </div>
        </div>
      ) : (
        <>
          {/* Row 2: Optional Left Signal Mode Switcher Rail (Tour/Demo only) + Box ③ */}
          <div className={hasRail ? `${railGrid} md:items-center` : ""}>
            {hasRail && (
              <aside
                data-tour="signals-switch"
                data-tour-rail="signals"
                inert={!showSignalsSwitch || (!!focus && focus !== "signals-switch")}
                aria-label={guide.demoModes}
                className={`flex flex-wrap gap-1.5 rounded-xl border border-slate-200/90 bg-white/90 p-2 shadow-2xs md:flex-col ${
                  !showSignalsSwitch ? "invisible pointer-events-none" : focus === "signals-switch" ? "relative z-1" : ""
                }`}
              >
                {!onChangeMode && (
                  <p className="w-full text-[11px] font-bold leading-tight text-slate-500">
                    {t.railFixedHint}
                  </p>
                )}
                {modeOptions.map((id) => {
                  const isActive = trial.supplyMode === id;
                  const label = guide.modes[id];
                  const cls = railOptionClass(isActive, Boolean(onChangeMode));
                  return onChangeMode ? (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => {
                        if (id !== trial.supplyMode) onChangeMode(id);
                      }}
                      className={cls}
                    >
                      <span>{label}</span>
                    </button>
                  ) : (
                    <div key={id} className={cls}>
                      <span>{label}</span>
                      {isActive && (
                        <span className="shrink-0 rounded bg-indigo-700 px-1 py-0.5 text-[10px] font-bold leading-none text-white">
                          {t.assignedTag}
                        </span>
                      )}
                    </div>
                  );
                })}
              </aside>
            )}

            <SignalPanel
              lang={lang}
              signals={signalsObserved}
              accuracy={signalAccuracy}
              // Reserve the hint row so the choice controls stay still when the first signal arrives.
              clue={snapshot || (!trial.isPractice && signalsObserved.length > 0) ? "" : undefined}
              feedback={!!feedback}
              guided={demo?.guided}
              inert={!!focus && focus !== "signals" && focus !== "signals-switch"}
            >
            {snapshot || feedback || demo?.exampleDraws ? null : buffering ? (
              <span className="text-base font-semibold text-slate-700">{t.loadingSignals}</span>
            ) : trial.supplyMode === "self_paced" ? (
              <button
                type="button"
                onClick={handleDrawSelfPacedSignal}
                data-guide-pulse={(focus === "signals" || focus === "signals-switch") && signalsObserved.length === 0 || undefined}
                disabled={submitting || paused || !!locked.current || !!snapshot}
                className="h-full w-full cursor-pointer rounded-xl border border-indigo-300 bg-indigo-50 text-base font-bold text-indigo-900 hover:bg-indigo-100 disabled:opacity-50"
              >
                {t.drawNextSignal}
              </button>
            ) : (
              <div className="w-full px-2">
                <div className="text-sm font-semibold text-slate-700">
                  {t.nextSignalIn(nextSignalRemainingSec)}
                </div>
                <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-200">
                  <div
                    className="h-full rounded-full bg-slate-700"
                    style={{ width: `${nextSignalProgressPct}%` }}
                  />
                </div>
              </div>
            )}
            </SignalPanel>
          </div>

          {/* Row 3: Optional Left Bonus Hint Cards (Tour/Demo only) + Box ④ */}
          <div className={hasRail ? `${railGrid} md:items-stretch` : ""}>
            {hasRail && !feedback && (
              <div className="flex flex-col justify-between gap-2.5 py-1">
                <BeliefBonusCard
                  lang={lang}
                  beliefIncentiveArm={beliefIncentiveArm}
                  inert={!showForecastBonus || (!!focus && focus !== "forecast-bonus")}
                  className={!showForecastBonus ? "invisible pointer-events-none" : focus === "forecast-bonus" ? "relative z-1" : ""}
                />

                <aside
                  data-tour-rail="choice"
                  inert={!showChoiceBonus || (!!focus && focus !== "choice")}
                  className={`rounded-xl border border-emerald-200/90 bg-emerald-50/65 p-2.5 text-left shadow-2xs ${
                    !showChoiceBonus ? "invisible pointer-events-none" : ""
                  }`}
                >
                  <div className="text-xs font-extrabold text-emerald-950">{t.payoffTitle}</div>
                  <p className="mt-1 text-[11px] font-bold leading-4 text-emerald-900">
                    {t.ifRight} {formatMoney(netWinPayoff, lang)}
                  </p>
                  <p className="text-[11px] font-semibold leading-4 text-slate-600">
                    {t.ifWrong} {formatMoney(netLossPayoff, lang)} · {t.choiceRailNote}
                  </p>
                </aside>
              </div>
            )}
            {!feedback ? (
              <section className={`${railMainCol}trial-panel`}>
              <ProbabilityBar
                readOnly={!!snapshot}
                lang={lang}
                displayPercent={displayPercent}
                priorBPct={priorBPct}
                disabled={submitting || paused || !!locked.current || !!snapshot}
                showNumberPrefix={!demo?.guided}
                inert={!!focus && focus !== "forecast"}
                onSelectPercent={(value) => {
                  setSliderPercent(value);
                  logSliderEvent("commit", value);
                }}
              />

              <ChoiceButtons
                lang={lang}
                disabled={submitting || paused || !!locked.current || !!snapshot}
                inert={!!focus && focus !== "choice"}
                onChoose={submitFinalDecision}
              />

            </section>
          ) : (
            <div data-tour="feedback" className={`${railMainCol}rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs text-center space-y-4`}>
              <div
                className={`mx-auto inline-flex rounded-full px-4 py-1 text-base font-bold ${
                  feedback.isCorrect
                    ? "bg-emerald-100 text-emerald-800"
                    : "bg-rose-100 text-rose-800"
                }`}
              >
                {feedback.isCorrect ? t.feedbackCorrect : t.feedbackIncorrect}
              </div>
              <dl className="mx-auto flex w-fit items-center divide-x divide-slate-200">
                {([[t.feedbackWinner, feedback.trueState], [t.feedbackChoice, feedback.chosenCard]] as const).map(([label, card]) => (
                  <div key={label} className="flex flex-col items-center gap-2 px-5 sm:flex-row sm:gap-3 sm:px-7">
                    <dt className="text-base font-semibold text-slate-700">{label}</dt>
                    <dd className="h-16 w-12 text-2xl [@media(max-height:670px)]:h-12 [@media(max-height:670px)]:w-9 [@media(max-height:670px)]:text-xl">
                      <CardFace letter={card} selected />
                    </dd>
                  </div>
                ))}
              </dl>
              <p className="text-base text-slate-600">
                {t.feedbackNetPayoff}{" "}
                <strong className="text-slate-900">
                  {formatMoney(feedback.choiceNetPayoff, lang)}
                </strong>
                {demo ? guide.demoNote : trial.isPractice && t.feedbackPracticeNote}
              </p>
              <div className={demo ? "flex flex-wrap items-center justify-center gap-3" : undefined}>
                {demo && (
                  <button type="button" onClick={demo.onReplay}
                    className="cursor-pointer rounded-xl border border-slate-300 px-5 py-3 text-base font-bold text-slate-800 hover:bg-slate-50">
                    {guide.retryDemo}
                  </button>
                )}
                {!demo?.hideNextButton && (
                  <button
                    type="button"
                    onClick={() => onTrialFinished(feedback.nextTrial)}
                    className="rounded-xl bg-slate-900 px-6 py-3.5 text-base font-bold text-white hover:bg-slate-800 cursor-pointer"
                  >
                    {demo ? guide.toPay : trial.isPractice && trial.trialIndex === totalInBlock
                      ? t.nextFinishPractice
                      : !trial.isPractice && trial.trialIndex === totalInBlock
                      ? previewWinner ? guide.finishPreview : t.nextViewSummary
                      : t.nextRound}
                  </button>
                )}
              </div>
            </div>
          )}
          </div>
        </>
      )}
    </div>
  );
}

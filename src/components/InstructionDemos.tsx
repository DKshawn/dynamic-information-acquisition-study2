"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, MoveRight, MoveUp, RotateCcw, X, Minus, Plus } from "lucide-react";
import { EXPERIMENT_CONFIG as config } from "@/config/experiment";
import { formatMoney, Lang, TRANSLATIONS } from "@/lib/i18n";
import type { BeliefIncentiveArm, CardOption, ClientTrial, SupplyMode } from "@/types/experiment";
import TrialRunner, { type TourTarget } from "./TrialRunner";

const limit = config.maxSignalsPerTrial;
const smallButton = "inline-flex min-h-9 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-700 shadow-2xs hover:bg-slate-50 disabled:opacity-45";
const stops = ["prior", "payoff", "mode", "signals", "forecast", "choice"] as const;

// No participant seed or scheduled trial is used for a demonstration.
function exampleRound(mode: SupplyMode) {
  const winner: CardOption = Math.random() < 0.5 ? "A" : "B";
  const other = winner === "A" ? "B" : "A";
  const trial: ClientTrial = {
    isPractice: true, trialIndex: 1, conditionId: "demo", repSet: 1,
    priorStrength: 0.5, priorB: 0.5, favoredCard: "none",
    signalDiagnosticity: config.signalDiagnosticity,
    supplyMode: mode,
    refreshIntervalMs: config.supplyModes[mode].refreshIntervalMs,
    stakeLevel: "low", stakeAmount: config.stakes.low.amount,
    costPerSignal: config.stakes.low.costPerSignal,
    signals: Array.from({ length: limit }, () =>
      Math.random() < config.signalDiagnosticity ? winner : other
    ),
  };
  return { winner, trial };
}

function ModePicker({ lang, mode, change }: {
  lang: Lang; mode: SupplyMode; change: (mode: SupplyMode) => void;
}) {
  const t = TRANSLATIONS[lang].instructions;
  return (
    <div role="group" aria-label={t.demoModes} className="flex flex-wrap items-center gap-1">
      <div className="flex rounded-lg bg-slate-100 p-0.5">
        {(["fast", "slow", "self_paced"] as const).map((id) => (
          <button key={id} type="button" aria-pressed={mode === id} onClick={() => { if (id !== mode) change(id); }}
            className="rounded-md px-2.5 py-2 text-xs font-bold text-slate-600 hover:bg-slate-200 aria-pressed:bg-indigo-700 aria-pressed:text-white">
            {t.modes[id]}
          </button>
        ))}
      </div>
    </div>
  );
}

// Position from the actual trial elements, including changes in wrapping on language switch.
function Spotlight({ target, feeHint, children }: {
  target: TourTarget; feeHint?: string; children: React.ReactNode;
}) {
  const note = useRef<HTMLDivElement>(null);
  const hole = useRef<HTMLDivElement>(null);
  const tip = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const box = tip.current!;
    const ring = hole.current!;
    const frame = box.parentElement!;
    const area = frame.querySelector<HTMLElement>(`[data-tour="${target}"]`);
    if (!area) return;
    const payoff = target === "signals" ? frame.querySelector<HTMLElement>('[data-tour="payoff"]') : null;

    const position = () => {
      const outer = frame.getBoundingClientRect();
      const rect = area.getBoundingClientRect();
      const { width, height } = box.getBoundingClientRect();
      const left = rect.left - outer.left;
      const top = rect.top - outer.top;
      const center = left + rect.width / 2;
      const padding = payoff ? 0 : 3;
      const padX = target === "forecast" ? 10 : padding;
      const gap = 37;
      const edge = 10;
      const x = Math.max(edge, Math.min(center - width / 2, outer.width - width - edge));
      const below = outer.height - top - rect.height;
      // Keep the signal tip below the grid so it never covers the changing payoffs.
      const above = !payoff && below < height + gap + edge && top > below;
      const y = above ? top - gap - height : top + rect.height + gap;
      Object.assign(ring.style, {
        width: `${rect.width + padX * 2}px`, height: `${rect.height + padding * 2}px`,
        left: `${left - padX}px`, top: `${top - padding}px`,
      });
      box.dataset.side = above ? "above" : "below";
      box.style.left = `${x}px`;
      box.style.top = `${y}px`;
      box.style.setProperty("--arrow-x", `${center - x}px`);
      box.style.visibility = "visible";
      let start = outer.top + Math.min(top, y);
      if (payoff && note.current) {
        const pay = payoff.getBoundingClientRect();
        const offset = pay.left - outer.left;
        const stacked = offset < 200;
        const hint = note.current;
        hint.dataset.stacked = String(stacked);
        hint.style.left = `${stacked ? offset + pay.width / 2 : offset - gap}px`;
        hint.style.top = `${pay.top - outer.top + (stacked ? -gap : pay.height / 2)}px`;
        hint.style.width = `${stacked ? Math.min(360, pay.width - 14) : offset - gap - 24}px`;
        hint.style.visibility = "visible";
        start = Math.min(start, pay.top, hint.getBoundingClientRect().top);
      }
      return { start, end: outer.top + Math.max(top + rect.height, y + height) };
    };

    const { start, end } = position();
    box.focus({ preventScroll: true });
    if (start < 0 || end > window.innerHeight) {
      window.scrollBy({ top: start - Math.max(10, (window.innerHeight - (end - start)) / 2) });
    }
    const observer = new ResizeObserver(position);
    observer.observe(frame);
    observer.observe(area);
    if (payoff) observer.observe(payoff);
    observer.observe(box);
    window.addEventListener("resize", position);
    return () => {
      window.removeEventListener("resize", position);
      observer.disconnect();
    };
  }, [target]);

  return (
    <>
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden rounded-2xl">
        <div ref={hole} className="guide-hole" />
      </div>
      {feeHint && (
        <div ref={note} className="guide-fee-hint" role="note" id="tour-fee-hint">
          {feeHint}
          <MoveRight size={30} strokeWidth={2.7} aria-hidden="true" />
        </div>
      )}
      <aside aria-describedby={feeHint ? "tour-fee-hint" : undefined} ref={tip} data-focus={target} tabIndex={-1} aria-labelledby="tour-tip-title" className="guide-tip">
        <MoveUp size={30} strokeWidth={2.7} className="guide-arrow" aria-hidden="true" />
        {children}
      </aside>
    </>
  );
}

interface RoundGuideProps {
  lang: Lang;
  beliefIncentiveArm: BeliefIncentiveArm;
  rounds: string;
  guided: boolean;
  onStep: (step: 0 | 1 | 2) => void;
}

export function RoundGuide({ lang, beliefIncentiveArm, rounds, guided, onStep }: RoundGuideProps) {
  const t = TRANSLATIONS[lang].instructions;
  const [index, setIndex] = useState(0);
  const [round, setRound] = useState(() => exampleRound("fast"));
  const [version, setVersion] = useState(0);
  const [phase, setPhase] = useState<"ready" | "playing" | "result">("ready");
  const [showResult, setShowResult] = useState(true);
  const mode = round.trial.supplyMode;
  const focus = guided ? stops[index] : phase === "result" && showResult ? "feedback" : undefined;

  function reset(mode: SupplyMode) {
    setRound(exampleRound(mode));
    setVersion((n) => n + 1);
    setPhase("ready");
    setShowResult(true);
  }

  function startDemo() {
    reset(mode);
    onStep(1);
  }

  function review() {
    reset("fast");
    setIndex(0);
    onStep(0);
  }

  return (
    <>
      {!guided && phase === "ready" && (
        <div className="mx-2 mt-2 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-indigo-100 bg-indigo-50 px-3 py-2">
          <button type="button" onClick={review} className="inline-flex items-center gap-1.5 text-sm font-bold text-indigo-800">
            <ArrowLeft size={15} />{t.reviewTour}
          </button>
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-sm font-semibold text-indigo-950">{t.demoModes}</span>
            <ModePicker lang={lang} mode={mode} change={reset} />
          </div>
        </div>
      )}
      <div className="guide-stage" data-tour-step={focus}>
        <TrialRunner key={version} lang={lang} beliefIncentiveArm={beliefIncentiveArm}
          trial={round.trial} totalInBlock={1} onTrialFinished={() => onStep(2)}
          demo={{
            winner: round.winner,
            guided,
            focus,
            onStart: () => setPhase("playing"),
            onResult: () => {
              setPhase("result");
              onStep(1);
            },
            onReplay: startDemo,
          }}
        />
        {focus && (
          <Spotlight target={focus} key={`${version}-${focus}`}
            feeHint={focus === "signals" ? t.signalFeeHint(formatMoney(round.trial.costPerSignal, lang)) : undefined}>
            <header className="flex items-center gap-2.5">
              {guided && (
                <span className="shrink-0 rounded-full bg-indigo-100 px-2.5 py-1 text-xs font-bold tabular-nums text-indigo-900">
                  {index + 1} / {stops.length}
                </span>
              )}
              <h2 id="tour-tip-title" className="text-base font-bold leading-snug text-slate-950">{t.tips[focus][0]}</h2>
              {focus === "feedback" && (
                <button type="button" aria-label={t.dismiss} title={t.dismiss} onClick={() => setShowResult(false)}
                  className="ml-auto rounded-lg p-1.5 text-slate-600 hover:bg-slate-100">
                  <X size={18} />
                </button>
              )}
            </header>
            <p className="mt-1.5 text-sm leading-5 text-slate-700">{t.tips[focus][1]}</p>
            {focus === "prior" && <p className="mt-2 text-xs font-semibold text-slate-600">{rounds}</p>}
            {focus === "signals" && (
              <div className="mt-2 flex items-center gap-1">
                <ModePicker lang={lang} mode={mode} change={reset} />
                <button type="button" className="rounded-lg p-2 text-slate-600 hover:bg-slate-100"
                  aria-label={t.replay} title={t.replay} onClick={() => reset(mode)}>
                  <RotateCcw size={16} />
                </button>
              </div>
            )}
            {guided && (
              <div className="mt-3 flex items-center justify-between gap-2">
                {index > 0 && (
                  <button type="button" className="inline-flex min-h-9 items-center gap-1.5 rounded-lg px-2 text-sm font-semibold text-slate-600 hover:bg-slate-100"
                    onClick={() => setIndex(index - 1)}>
                    <ArrowLeft size={15} />{t.back}
                  </button>
                )}
                <button type="button" className="ml-auto inline-flex min-h-9 items-center gap-2 rounded-lg bg-indigo-700 px-4 py-2 text-sm font-bold text-white hover:bg-indigo-800"
                  onClick={() => index === stops.length - 1 ? startDemo() : setIndex(index + 1)}>
                  {index === stops.length - 1 ? t.fullDemo : t.next}<ArrowRight size={16} />
                </button>
              </div>
            )}
          </Spotlight>
        )}
      </div>
      {!guided && phase === "ready" && (
        <div className="mx-2 mt-1 flex justify-end">
          <button type="button" onClick={() => onStep(2)} className={smallButton}>{t.toPay}</button>
        </div>
      )}
    </>
  );
}

export function PayGuide({ lang, incentivized }: { lang: Lang; incentivized: boolean }) {
  const t = TRANSLATIONS[lang].instructions;
  const [count, setCount] = useState(0);
  const money = (amount: number) => formatMoney(amount, lang);
  return (
    <div className="space-y-4">
      <section className="rounded-2xl border border-slate-200 p-4 sm:px-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-bold">{t.choiceTitle}</h3>
          <div className="flex items-center gap-2 text-sm font-medium">
            <span className="mr-1 text-slate-600">{t.signalCount}</span>
            <button type="button" className={smallButton} aria-label={t.removeSignal} disabled={count === 0}
              onClick={() => setCount((n) => Math.max(0, n - 1))}>
              <Minus size={16} />
            </button>
            <output className="w-6 text-center text-base font-bold tabular-nums">{count}</output>
            <button type="button" className={smallButton} aria-label={t.addSignal} disabled={count === limit}
              onClick={() => setCount((n) => Math.min(limit, n + 1))}>
              <Plus size={16} />
            </button>
          </div>
        </div>
        <p className="mt-2 text-sm leading-relaxed text-slate-700">{t.choiceRule(money(config.choiceTrialBudget))}</p>
        <div className="mt-3 overflow-hidden rounded-xl border border-slate-200">
          <table className="w-full table-fixed text-center text-sm tabular-nums" aria-label={t.choiceTitle}>
            <thead className="bg-slate-50 text-slate-600">
              <tr>{[t.prize, t.fee, t.right, t.wrong].map((heading) => (
                <th key={heading} scope="col" className="px-1 py-2 text-[13px] font-semibold">{heading}</th>
              ))}</tr>
            </thead>
            <tbody aria-live="polite">
              {Object.entries(config.stakes).map(([id, stake]) => {
                const remaining = config.choiceTrialBudget - count * stake.costPerSignal;
                return (
                  <tr key={id} className="border-t border-slate-100">
                    <th scope="row" className="py-2 font-medium">{money(stake.amount)}</th>
                    <td>{money(stake.costPerSignal)}</td>
                    <td className="bg-indigo-50/50 font-bold text-indigo-950">{money(remaining + stake.amount)}</td>
                    <td className="bg-indigo-50/50 font-bold text-indigo-950">{money(remaining)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
      <section className="rounded-2xl bg-slate-50 p-4 sm:px-5">
        <h3 className="font-bold">{incentivized ? t.incTitle : t.flatTitle}</h3>
        <p className="mt-1 text-sm leading-relaxed text-slate-700">
          {incentivized ? t.incRule(money(config.beliefBonusAmount)) : t.flatRule(money(config.noIncentiveFlatBonus))}
        </p>
        {incentivized && (
          <details className="mt-2 text-sm">
            <summary className="cursor-pointer font-semibold text-indigo-800">{t.formulaLabel}</summary>
            <p className="mt-2 leading-relaxed text-slate-700">{t.formula}</p>
          </details>
        )}
      </section>
    </div>
  );
}

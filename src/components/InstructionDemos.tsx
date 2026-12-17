"use client";

import { studyCopy } from "@/lib/study-copy";
import { useLayoutEffect, useRef, useState } from "react";
import { ArrowDown, ArrowLeft, ArrowRight, MoveRight, MoveUp, RotateCcw } from "lucide-react";
import { EXPERIMENT_CONFIG as config } from "@/config/experiment";
import { formatMoney, Lang, TRANSLATIONS } from "@/lib/i18n";
import type { BeliefIncentiveArm, CardOption, ClientTrial, StakeArm, SupplyMode } from "@/types/experiment";
import { flushSync } from "react-dom";
import SignalSource, { ThreeDecksVisual, type DrawExample } from "./SignalSource";
import TrialRunner, { type TourTarget } from "./TrialRunner";

const smallButton = "inline-flex min-h-9 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-700 shadow-2xs hover:bg-slate-50 disabled:opacity-45";
const introStops = ["goal", "source"] as const;
const tourStops = [
  "prior",
  "prior-switch",
  "payoff",
  "mode",
  "signals",
  "signals-switch",
  "forecast",
  "forecast-bonus",
  "choice",
] as const;

function useTourHeading(topic?: string) {
  const heading = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => {
    heading.current?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, [topic]);
  return heading;
}

function TourGoal({ lang, onNext }: { lang: Lang; onNext: () => void }) {
  const t = TRANSLATIONS[lang].instructions;
  const heading = useTourHeading();

  return (
    <section aria-labelledby="tour-goal" className="mx-2 mt-2 rounded-2xl border border-slate-200 bg-white px-4 py-7 text-center shadow-sm sm:px-8 sm:py-10">
      <div className="mx-auto flex max-w-3xl flex-col items-center">
        <span className="rounded-full bg-indigo-100 px-3.5 py-1 text-sm font-bold tabular-nums text-indigo-900">
          1 / {introStops.length}
        </span>
        <h2 id="tour-goal" ref={heading} tabIndex={-1} className="mt-3 text-balance text-2xl font-extrabold tracking-tight outline-none sm:text-[32px]">
          {t.goal.title}
        </h2>
        <p className="mt-3 whitespace-pre-line text-balance text-base leading-7 text-slate-700 sm:text-lg">{t.goal.setup}</p>

        <div className="my-5 w-full max-w-3xl space-y-3">
          <ThreeDecksVisual lang={lang} />
          <div className="flex flex-col items-center gap-2 pt-1">
            <ArrowDown size={22} className="text-indigo-600" aria-hidden="true" />
            <div className="flex flex-wrap items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-5 py-3 shadow-2xs">
              <div
                aria-hidden="true"
                className="flex aspect-[3/4] w-14 items-center justify-center rounded-xl border-2 border-indigo-400 bg-slate-800 text-2xl font-extrabold text-white shadow-sm"
              >
                ?
              </div>
              <p className="max-w-xs text-left text-sm font-bold leading-snug text-slate-800 sm:text-base">
                {t.goal.deckTargetNote}
              </p>
            </div>
          </div>
        </div>

        <p className="text-balance text-lg font-semibold leading-7">{t.goal.choice}</p>
        <p className="mt-1.5 text-balance text-base leading-6 text-slate-600">{t.goal.tradeoff}</p>
        <button type="button" onClick={onNext}
          className="mt-6 inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-indigo-700 px-8 text-base font-bold text-white hover:bg-indigo-800">
          {t.next}<ArrowRight size={18} aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}

function SignalStep({
  lang,
  index,
  canNext,
  onSourceComplete,
  onBack,
  onNext,
}: {
  lang: Lang;
  index: number;
  canNext: boolean;
  onSourceComplete: () => void;
  onBack: () => void;
  onNext: (example: DrawExample) => void;
}) {
  const t = TRANSLATIONS[lang].instructions;
  const heading = useTourHeading("source");

  return (
    <section aria-labelledby="tour-source" className="mx-2 mt-1.5 rounded-2xl border border-slate-200 bg-white px-3 py-2.5 text-center shadow-sm md:px-6">
      <div className="mb-1.5 flex items-center justify-center gap-2">
        <span className="shrink-0 rounded-full bg-indigo-100 px-3.5 py-0.5 text-sm font-bold tabular-nums text-indigo-900">
          {index + 1} / {introStops.length}
        </span>
        <h2 id="tour-source" ref={heading} tabIndex={-1} className="text-balance text-xl font-extrabold tracking-tight outline-none md:text-2xl">
          {t.source.title}
        </h2>
      </div>
      <SignalSource
        lang={lang}
        initialCompleted={canNext}
        onComplete={onSourceComplete}
        onExitBack={onBack}
        onExitNext={onNext}
      />
    </section>
  );
}

function exampleHint(lang: Lang, countA: number) {
  const b = 10 - countA;
  return {
    zh: ["还是刚才那一局", `上方的 ${countA} 张 A 和 ${b} 张 B 表示抽牌前的概率。刚才抽出的球，按原来的顺序排在信号栏里。请结合两者判断隐藏卡是 A 还是 B。`],
    en: ["The same example on screen", `The ${countA} A cards and ${b} B cards show the starting odds. The balls are now signals, in the order drawn. Use both to judge which card is hidden.`],
    ja: ["さっきの例を画面で見ると", `上の A ${countA}枚と B ${b}枚が最初の確率を表します。引いた玉は順番にシグナル欄に並びます。両方を手がかりに当たりを予想します。`],
  }[lang];
}

// No participant seed or scheduled trial is used for a demonstration.
function exampleRound(mode: SupplyMode, stakeArm: StakeArm, priorB: 0.2 | 0.5 | 0.8 = 0.5) {
  const winner: CardOption = Math.random() < priorB ? "B" : "A";
  const trial: ClientTrial = {
    isPractice: true, trialIndex: 1, conditionId: "demo", repSet: 1,
    priorStrength: priorB === 0.5 ? 0.5 : 0.8,
    priorB,
    favoredCard: priorB === 0.2 ? "A" : priorB === 0.8 ? "B" : "none",
    signalDiagnosticity: config.signalDiagnosticity,
    supplyMode: mode,
    refreshIntervalMs: config.supplyModes[mode].refreshIntervalMs,
    stakeArm, stakeLevel: "low", stakeAmount: config.stakeMenus[stakeArm].low,
    discountFactor: config.discountFactor,
    costPerSignal: null,
    signals: [],
  };
  return { winner, trial };
}

// Position from the actual trial elements, including changes in wrapping on language switch.
function Spotlight({ target, feeHint, linkExample, children }: {
  target: TourTarget; feeHint?: string; linkExample?: boolean; children: React.ReactNode;
}) {
  const note = useRef<HTMLDivElement>(null);
  const hole = useRef<HTMLDivElement>(null);
  const tip = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const box = tip.current!;
    const ring = hole.current!;
    const frame = box.parentElement!;
    const area = frame.querySelector<HTMLElement>(`[data-tour="${linkExample ? "signals" : target}"]`);
    const deck = linkExample ? frame.querySelector<HTMLElement>('[data-tour="prior"]') : null;
    if (!area) return;
    const payoff = (target === "signals" || target === "signals-switch") ? frame.querySelector<HTMLElement>('[data-tour="payoff"]') : null;
    const signals = target === "signals-switch" ? frame.querySelector<HTMLElement>('[data-tour="signals"]') : null;

    const position = () => {
      const outer = frame.getBoundingClientRect();
      const rect = area.getBoundingClientRect();
      const { width, height } = box.getBoundingClientRect();
      const left = rect.left - outer.left;
      const top = rect.top - outer.top;
      const center = left + rect.width / 2;
      const padding = payoff ? 0 : 3;
      const padX = target === "forecast" ? 10 : padding;
      const gap = window.innerHeight <= 660 ? 30 : 37;
      const edge = 10;
      const x = Math.max(edge, Math.min(center - width / 2, outer.width - width - edge));
      const below = outer.height - top - rect.height;
      // Keep the signal tip below the grid so it never covers the changing payoffs.
      const above = !deck && !payoff && below < height + gap + edge && top > below;
      const y = above ? top - gap - height :
        Math.max(top + rect.height, signals ? signals.getBoundingClientRect().bottom - outer.top : 0) + gap;
      Object.assign(ring.style, {
        width: `${rect.width + padX * 2}px`, height: `${rect.height + padding * 2}px`,
        left: `${left - padX}px`, top: `${top - padding}px`,
      });
      box.dataset.side = above ? "above" : "below";
      box.style.left = `${x}px`;
      box.style.top = `${y}px`;
      box.style.setProperty("--arrow-x", `${center - x}px`);
      box.style.visibility = "visible";
      let start = deck?.getBoundingClientRect().top ?? outer.top + Math.min(top, y);
      let end = outer.top + Math.max(top + rect.height, y + height);
      if (payoff && note.current) {
        const pay = payoff.getBoundingClientRect();
        const offset = pay.left - outer.left;
        const stacked = offset < 200;
        const hint = note.current;
        hint.dataset.stacked = String(stacked);
        hint.style.left = `${stacked ? offset + pay.width / 2 : offset - gap}px`;
        hint.style.top = `${pay.top - outer.top + (stacked ? -gap : pay.height / 2)}px`;
        hint.style.width = `${stacked ? Math.min(380, pay.width - 14) : Math.min(400, offset - gap - 24)}px`;
        hint.style.visibility = "visible";
        start = Math.min(start, pay.top, hint.getBoundingClientRect().top);
      }
      return { start, end };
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
    if (signals) observer.observe(signals);
    observer.observe(box);
    window.addEventListener("resize", position);
    return () => {
      window.removeEventListener("resize", position);
      observer.disconnect();
    };
  }, [target, linkExample]);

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
  stakeArm: StakeArm;
  stage: "intro" | "tour" | "demo";
  onStep: (step: 0 | 1 | 2 | 3) => void;
}

export function RoundGuide({ lang, beliefIncentiveArm, stakeArm, stage, onStep }: RoundGuideProps) {
  const t = TRANSLATIONS[lang].instructions;
  const [introIndex, setIntroIndex] = useState(0);
  const [tourIndex, setTourIndex] = useState(0);
  const [sourceWatched, setSourceWatched] = useState(false);
  const [round, setRound] = useState(() => exampleRound("fast", stakeArm));
  const [version, setVersion] = useState(0);
  const [phase, setPhase] = useState<"ready" | "playing" | "result">("ready");
  const mode = round.trial.supplyMode;
  const priorB = round.trial.priorB as 0.2 | 0.5 | 0.8;
  const guided = stage === "tour";
  const focus = guided ? tourStops[tourIndex] : undefined;

  function reset(nextMode: SupplyMode, nextPriorB: 0.2 | 0.5 | 0.8 = priorB) {
    setRound(exampleRound(nextMode, stakeArm, nextPriorB));
    setVersion((n) => n + 1);
    setPhase("ready");
  }

  const [example, setExample] = useState<DrawExample | null>(null);

  const linked = focus === "prior" ? example : null;
  const hint = linked ? exampleHint(lang, linked.countA) : null;
  const examplePrior = (a: number) => a === 5 ? 0.5 : a > 5 ? 0.2 : 0.8;

  function enterTour(source: DrawExample) {
    const show = () => {
      setExample(source);
      reset("fast", examplePrior(source.countA));
      setTourIndex(0);
      onStep(1);
    };
    // Capture the real deck and each ball before replacing the illustration.
    // The browser interpolates to the live board after Spotlight positions it.
    if (!document.startViewTransition || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      show();
      return;
    }
    const transition = document.startViewTransition(() => flushSync(show));
    transition.ready.catch(() => {}); // A resize can skip motion without skipping the update.
  }

  function exitTourToIntro() {
    if (focus === "signals" || focus === "signals-switch") reset("fast", 0.5);
    setIntroIndex(introStops.length - 1);
    onStep(0);
  }

  function startDemo() {
    reset("fast", 0.5);
    onStep(2);
  }

  function reviewTour() {
    reset("fast", example ? examplePrior(example.countA) : 0.5);
    setTourIndex(0);
    onStep(1);
  }

  // Phase 1: Task workflow and animation walkthrough, separated from the screen tour.
  if (stage === "intro") {
    const introTopic = introStops[introIndex];
    if (introTopic === "goal") {
      return <TourGoal lang={lang} onNext={() => setIntroIndex(1)} />;
    }
    return (
      <SignalStep
        lang={lang}
        index={introIndex}
        canNext={sourceWatched}
        onSourceComplete={() => setSourceWatched(true)}
        onBack={() => setIntroIndex(introIndex - 1)}
        onNext={enterTour}
      />
    );
  }

  // Phase 2 & 3: Merged Screen & Pay tour on live trial layout, followed by one unguided practice demo.
  const incentivized = beliefIncentiveArm === "incentivized";
  const money = (amount: number) => formatMoney(amount, lang);

  return (
    <>
      {stage === "tour" && (
        <div className="mx-2 mt-2 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-2 text-emerald-950 shadow-2xs">
          <h3 className="text-sm font-extrabold sm:text-base">{t.payHeading}</h3>
          <p className="text-xs font-bold sm:text-sm">
            {t.base(money(config.basePay), incentivized ? t.incTitle : t.flatTitle)}
          </p>
        </div>
      )}
      {stage === "demo" && phase !== "result" && (
        <div className="mx-2 mt-2 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-indigo-100 bg-indigo-50 px-3 py-2">
          <button type="button" onClick={reviewTour} className="inline-flex cursor-pointer items-center gap-1.5 text-sm font-bold text-indigo-800">
            <ArrowLeft size={15} />{t.reviewTour}
          </button>
          <button
            type="button"
            onClick={() => reset(mode, priorB)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-indigo-200 bg-white px-3 py-1 text-xs font-bold text-indigo-800 hover:bg-indigo-100/50 sm:text-sm"
          >
            <RotateCcw size={14} aria-hidden="true" />
            {t.replay}
          </button>
        </div>
      )}
      <div className="guide-stage" data-tour-step={focus} data-linked-example={linked ? "" : undefined}>
        <TrialRunner key={version} lang={lang} beliefIncentiveArm={beliefIncentiveArm}
          trial={round.trial} totalInBlock={1} onTrialFinished={() => onStep(3)}
          demo={{
            winner: round.winner,
            exampleDraws: linked?.draws,
            guided,
            focus,
            onStart: () => setPhase("playing"),
            onResult: () => {
              setPhase("result");
              onStep(2);
            },
            onReplay: startDemo,
            onChangePriorB: (nextPriorB) => reset(mode, nextPriorB),
            onChangeMode: (nextMode) => reset(nextMode, priorB),
          }}
        />
        {focus && (
          <Spotlight linkExample={!!linked} target={focus} key={`${version}-${focus}`}
            feeHint={focus === "signals" ? t.discountHint : undefined}>
            <header className="flex items-center gap-2.5">
              {guided && (
                <span className="shrink-0 rounded-full bg-indigo-100 px-2.5 py-1 text-xs font-bold tabular-nums text-indigo-900">
                  {tourIndex + 1} / {tourStops.length}
                </span>
              )}
              <h2 id="tour-tip-title" className="text-lg font-bold leading-snug text-slate-950">{hint?.[0] ?? t.tips[focus][0]}</h2>
            </header>
            <p className="mt-1.5 text-[15px] leading-6 text-slate-700">{hint ? hint[1] : focus === "signals" ? studyCopy[lang].reading
              : focus === "signals-switch" ? studyCopy[lang].switchHint
              : focus === "forecast" ? studyCopy[lang].guideClick : t.tips[focus][1]}</p>
            {guided && focus === "forecast-bonus" && (
              <div className="mt-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm font-semibold leading-5 text-emerald-950">
                <strong className="mr-1.5 text-emerald-900">
                  {incentivized ? t.incTitle : t.flatTitle}:
                </strong>
                {incentivized
                  ? studyCopy[lang].pay + " " + money(config.beliefBonusAmount)
                  : t.flatRule(money(config.noIncentiveFlatBonus))}
              </div>
            )}
            {guided && (focus === "signals" || focus === "signals-switch") && (
              <div className="mt-2.5 flex items-center justify-end">
                <button type="button" className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100"
                  aria-label={t.replay} title={t.replay} onClick={() => reset(mode, priorB)}>
                  <RotateCcw size={14} aria-hidden="true" />
                  {t.replay}
                </button>
              </div>
            )}
            {guided && (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <button type="button" className="inline-flex min-h-9 items-center gap-1.5 rounded-lg px-2 text-sm font-semibold text-slate-600 hover:bg-slate-100"
                  onClick={() => {
                    if (tourIndex === 0) {
                      exitTourToIntro();
                    } else {
                      if (focus === "signals") reset("fast", priorB);
                      if (tourIndex === 1 && example) reset("fast", examplePrior(example.countA));
                      setTourIndex(tourIndex - 1);
                    }
                  }}>
                  <ArrowLeft size={15} />{t.back}
                </button>
                <button type="button" className="inline-flex min-h-9 items-center gap-2 rounded-lg bg-indigo-700 px-4 py-2 text-sm font-bold text-white hover:bg-indigo-800"
                  onClick={() => {
                    if (tourIndex === tourStops.length - 1) {
                      startDemo();
                    } else {
                      if (focus === "signals-switch") reset("fast", priorB);
                      setTourIndex(tourIndex + 1);
                    }
                  }}>
                  {linked ? t.tips["prior-switch"][0] : tourIndex === tourStops.length - 1 ? t.fullDemo : t.next}<ArrowRight size={16} />
                </button>
              </div>
            )}
          </Spotlight>
        )}
      </div>
      {stage === "demo" && phase !== "result" && (
        <div className="mx-2 mt-1 flex justify-end">
          <button type="button" onClick={() => onStep(3)} className={smallButton}>{t.toPay}</button>
        </div>
      )}
    </>
  );
}

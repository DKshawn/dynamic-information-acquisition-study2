import { useCallback, useLayoutEffect, useRef, useState } from "react";
import { ArrowDown, ArrowLeft, ArrowRight, Check, EyeOff, RotateCcw } from "lucide-react";
import { EXPERIMENT_CONFIG } from "@/config/experiment";
import { TRANSLATIONS, type Lang } from "@/lib/i18n";
import type { CardOption } from "@/types/experiment";
import SignalDraw, { type AnimationStage } from "./SignalDraw";

const [even, strong] = EXPERIMENT_CONFIG.priorStrengths;
const favored = Math.round(10 * strong);
const chances = [favored, Math.round(10 * even), 10 - favored];

export type DrawExample = { countA: number; draws: CardOption[] };

type Deal = {
  countA: number;
  ticket: number;
  hypothetical: boolean;
  midSlots: number[];
  slots: number[];
};
type Phase = "showing" | "flipping" | "shuffling" | "picking" | "chosen" | "moving" | "ready";

function randomSlots(): number[] {
  const arr = Array.from({ length: 10 }, (_, i) => i);
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function newDeal(countA: number, show?: CardOption): Deal {
  // Picking a specific side keeps the same visual flow while illustrating Case A or Case B.
  const ticket = show === "A" ? 0 : show === "B" ? countA : Math.floor(Math.random() * 10);
  return {
    countA,
    ticket,
    hypothetical: !!show,
    midSlots: randomSlots(),
    slots: randomSlots(),
  };
}

function smooth(t: number) {
  const p = Math.max(0, Math.min(1, t));
  return p * p * (3 - 2 * p);
}

export function DeckPips({ countA, className = "mt-1.5" }: { countA: number; className?: string }) {
  return (
    <div data-deck-pips="" className={`grid grid-cols-10 gap-0.5 ${className}`} aria-hidden="true">
      {Array.from({ length: 10 }, (_, i) => {
        const isA = i < countA;
        return (
          <span
            key={i}
            className={`flex aspect-[3/4] items-center justify-center rounded-[3px] border text-[10px] font-extrabold leading-none ${
              isA
                ? "border-blue-300 bg-blue-50 text-blue-700"
                : "border-red-300 bg-red-50 text-red-700"
            }`}
          >
            {isA ? "A" : "B"}
          </span>
        );
      })}
    </div>
  );
}

export function ThreeDecksVisual({
  lang,
  selectedCountA,
  onSelectDeck,
}: {
  lang: Lang;
  selectedCountA?: number;
  onSelectDeck?: (countA: number) => void;
}) {
  const w = TRANSLATIONS[lang].instructions.winner;
  const s = TRANSLATIONS[lang].instructions.source;

  return (
    <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
      {chances.map((n, index) => {
        const isSelected = selectedCountA === n;
        const inner = (
          <>
            <div className="flex items-center justify-between gap-1.5">
              <span className="text-xs font-extrabold text-slate-800 sm:text-sm">
                {s.deckName(index + 1)}
              </span>
              {isSelected ? (
                <span className="rounded-full bg-indigo-700 px-2 py-0.5 text-[11px] font-bold text-white">
                  {s.selectedDeckBadge}
                </span>
              ) : (
                <span className="text-[11px] font-semibold text-slate-500">
                  {n * 10}% / {100 - n * 10}%
                </span>
              )}
            </div>

            {/* 10-card miniature deck diagram */}
            <DeckPips countA={n} className={isSelected ? "mt-1.5 example-deck" : "mt-1.5"} />

            <div className="mt-1.5 flex items-center justify-between gap-1 text-[11px] font-bold sm:text-xs">
              <span className="rounded bg-sky-100/90 px-1.5 py-0.5 text-sky-900">
                {w.deckCount(n, "A")}
              </span>
              <span className="rounded bg-rose-100/90 px-1.5 py-0.5 text-rose-900">
                {w.deckCount(10 - n, "B")}
              </span>
            </div>
          </>
        );

        const baseCls = `rounded-xl border px-2.5 py-2 text-left transition ${
          isSelected
            ? "border-indigo-500 bg-indigo-50/45 ring-2 ring-indigo-300/60 shadow-2xs"
            : onSelectDeck
              ? "border-slate-200 bg-white hover:border-indigo-300 hover:bg-slate-50"
              : "border-slate-200 bg-white"
        }`;

        return onSelectDeck ? (
          <button
            key={n}
            type="button"
            aria-pressed={isSelected}
            onClick={() => onSelectDeck(n)}
            className={`${baseCls} cursor-pointer`}
          >
            {inner}
          </button>
        ) : (
          <div key={n} className={baseCls}>
            {inner}
          </div>
        );
      })}
    </div>
  );
}

export function CardFace({
  letter,
  selected,
  hiddenCard = false,
}: {
  letter: CardOption;
  selected: boolean;
  hiddenCard?: boolean;
}) {
  if (hiddenCard) {
    return (
      <span
        className={`relative grid h-full w-full place-items-center rounded-lg border-2 font-extrabold text-white shadow-xs transition-all duration-300 ${
          selected
            ? "border-indigo-400 bg-indigo-800 ring-2 ring-indigo-300"
            : "border-slate-700 bg-slate-800"
        }`}
      >
        <span className="pointer-events-none absolute inset-1.5 rounded border border-slate-500/50" />
        <span className="absolute top-[12%] left-[15%] hidden size-[0.18em] rotate-45 bg-slate-400 sm:block" />
        ?
        <span className="absolute right-[15%] bottom-[12%] hidden size-[0.18em] rotate-45 bg-slate-400 sm:block" />
      </span>
    );
  }
  const a = letter === "A";
  return (
    <span
      className={`relative grid h-full w-full place-items-center rounded-lg border font-extrabold shadow-xs transition-all duration-300 ${
        selected
          ? a
            ? "border-blue-700 bg-blue-600 text-white"
            : "border-red-700 bg-red-600 text-white"
          : a
          ? "border-blue-200 bg-white text-blue-700"
          : "border-red-200 bg-white text-red-700"
      }`}
    >
      {letter}
    </span>
  );
}

// Keep the stage mounted cleanly; the picked card lifts out of the 10-card deck
// and lands inside the "Card to Guess" frame while the deck tucks away.
function useDealMotion(
  deal: Deal,
  dealVersion: number,
  onReady: () => void
) {
  const scene = useRef<HTMLDivElement>(null);
  const deck = useRef<HTMLDivElement>(null);
  const cursor = useRef<HTMLDivElement>(null);
  const source = useRef<HTMLDivElement>(null);
  const destination = useRef<HTMLDivElement>(null);
  const [phase, setPhase] = useState<Phase>(deal.hypothetical ? "ready" : "showing");

  const onReadyRef = useRef(onReady);
  onReadyRef.current = onReady;

  useLayoutEffect(() => {
    const root = scene.current;
    const deckEl = deck.current;
    const outline = cursor.current;
    const startCard = source.current;
    const target = destination.current;
    const face = target?.firstElementChild;
    if (!root || !deckEl || !outline || !startCard || !target || !(face instanceof HTMLElement)) return;

    const resetDeckTransforms = () => {
      for (let i = 0; i < 10; i++) {
        const el = deckEl.children[i];
        if (el instanceof HTMLElement) {
          el.style.transform = "";
          el.style.zIndex = "";
        }
      }
    };

    if (deal.hypothetical) {
      root.style.setProperty("--spread", "0");
      face.style.transform = "";
      outline.style.opacity = "0";
      resetDeckTransforms();
      setPhase("ready");
      return;
    }

    root.style.setProperty("--spread", "1");
    face.style.transform = "";
    outline.style.opacity = "0";
    resetDeckTransforms();
    setPhase("showing");

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    // Stage 1: brief face-up view (1.2s) -> flip (0.55s) -> shuffle (1.75s) -> sweep (1.7s) -> chosen (0.9s) -> move ? card (1.15s) -> linger
    const flipAt = 1200;
    const shuffleAt = flipAt + 550;
    const scanStart = shuffleAt + 1750;
    const pickAt = scanStart + 1700;
    const liftAt = pickAt + 900;
    const landAt = liftAt + 1150;
    const readyAt = landAt + 450;
    const doneAt = readyAt + 650;
    const targetSlot = deal.slots[deal.ticket];
    const start = performance.now();
    let initial: DOMRect | undefined;
    let previous: Phase = "showing";
    let completed = false;
    let frame = 0;

    const applyShuffle = (u: number) => {
      for (let i = 0; i < 10; i++) {
        const el = deckEl.children[i];
        if (!(el instanceof HTMLElement)) continue;
        const endOffset = (deal.slots[i] - i) * 100;
        if (u >= 1) {
          el.style.transform = `translateX(${endOffset}%)`;
          el.style.zIndex = "";
          continue;
        }
        const midOffset = (deal.midSlots[i] - i) * 100;
        let xPct: number;
        let yPx: number;
        let deg: number;
        if (u < 0.36) {
          // Wave 1: gather toward the center with gentle fan offset
          const p = smooth(u / 0.36);
          const centerOffset = (4.5 - i) * 78;
          xPct = centerOffset * p;
          yPx = (i % 2 === 0 ? -15 : 15) * Math.sin(Math.PI * p);
          deg = (i - 4.5) * 1.4 * p;
        } else if (u < 0.68) {
          // Wave 2: crisscross past each other into mid-shuffle order
          const p = smooth((u - 0.36) / 0.32);
          const fromX = (4.5 - i) * 78;
          xPct = fromX + (midOffset - fromX) * p;
          yPx = (i % 2 === 0 ? 14 : -14) * Math.sin(Math.PI * p);
          deg = ((i - 4.5) * 1.4) * (1 - p) + (i % 2 === 0 ? -4 : 4) * Math.sin(Math.PI * p);
        } else {
          // Wave 3: settle smoothly into final shuffled slots
          const p = smooth((u - 0.68) / 0.32);
          xPct = midOffset + (endOffset - midOffset) * p;
          yPx = (i % 2 === 0 ? -9 : 9) * Math.sin(Math.PI * p);
          deg = (i % 2 === 0 ? 3 : -3) * Math.sin(Math.PI * p);
        }
        el.style.transform = `translate3d(${xPct}%, ${yPx}px, 0) rotate(${deg}deg)`;
        el.style.zIndex = String(i % 2 === 0 ? 2 : 1);
      }
    };

    const tick = (now: number) => {
      const ms = reduce.matches ? doneAt : Math.max(0, now - start);
      const next: Phase =
        ms < flipAt
          ? "showing"
          : ms < shuffleAt
          ? "flipping"
          : ms < scanStart
          ? "shuffling"
          : ms < pickAt
          ? "picking"
          : ms < liftAt
          ? "chosen"
          : ms < readyAt
          ? "moving"
          : "ready";

      if (ms >= shuffleAt) {
        const u = Math.min(1, Math.max(0, (ms - shuffleAt) / (scanStart - shuffleAt)));
        applyShuffle(u);
      }

      const scanDenom = Math.max(1, pickAt - scanStart);
      const scan = Math.min(1, Math.max(0, (ms - scanStart) / scanDenom));
      outline.style.opacity = ms >= scanStart ? "1" : "0";
      const position = Math.floor((10 + targetSlot) * (1 - (1 - scan) ** 2)) % 10;
      outline.style.transform = `translateX(${position * 100}%)`;

      if (ms >= liftAt) {
        initial ??= startCard.getBoundingClientRect();
        const t = smooth((ms - liftAt) / (landAt - liftAt));
        const end = target.getBoundingClientRect();
        const dx = initial.x + initial.width / 2 - end.x - end.width / 2;
        const dy = initial.y + initial.height / 2 - end.y - end.height / 2;
        const bend = 4 * t * (1 - t);
        const scale = 1 + (initial.width / end.width - 1) * (1 - t) + 0.14 * bend;
        face.style.transform = `translate(${dx * (1 - t)}px, ${
          dy * (1 - t) - 14 * bend
        }px) rotate(${5 * bend}deg) scale(${scale})`;
        root.style.setProperty("--spread", String(1 - t));
      }
      if (previous !== next) {
        previous = next;
        setPhase(next);
      }
      if (ms < doneAt) {
        frame = requestAnimationFrame(tick);
      } else if (!completed) {
        completed = true;
        onReadyRef.current();
      }
    };
    tick(start);
    return () => {
      cancelAnimationFrame(frame);
      resetDeckTransforms();
    };
  }, [deal, dealVersion]);

  return { scene, deck, cursor, source, destination, phase };
}

export default function SignalSource({
  lang,
  previewStage,
  initialCompleted = false,
  onComplete,
  onExitBack,
  onExitNext,
}: {
  lang: Lang;
  previewStage?: "peek" | "sealed";
  initialCompleted?: boolean;
  onComplete?: () => void;
  onExitBack?: () => void;
  onExitNext?: (example: DrawExample) => void;
}) {
  return (
    <Example
      lang={lang}
      previewStage={previewStage}
      initialCompleted={initialCompleted}
      onComplete={onComplete}
      onExitBack={onExitBack}
      onExitNext={onExitNext}
    />
  );
}

function Example({
  lang,
  previewStage,
  initialCompleted = false,
  onComplete,
  onExitBack,
  onExitNext,
}: {
  lang: Lang;
  previewStage?: "peek" | "sealed";
  initialCompleted?: boolean;
  onComplete?: () => void;
  onExitBack?: () => void;
  onExitNext?: (example: DrawExample) => void;
}) {
  const [deal, setDeal] = useState<Deal>(() =>
    newDeal(10 - favored, previewStage ? "B" : undefined)
  );
  const [dealVersion, setDealVersion] = useState(0);
  const [stage, setStage] = useState<AnimationStage>(
    previewStage === "sealed" ? 4 : previewStage === "peek" ? 2 : 1
  );
  const [exampleSide, setExampleSide] = useState<CardOption>("A");
  const [stageRun, setStageRun] = useState(0);
  const [stageDone, setStageDone] = useState(Boolean(previewStage));
  const [maxReached, setMaxReached] = useState<AnimationStage>(
    previewStage === "sealed" || initialCompleted ? 4 : previewStage === "peek" ? 2 : 1
  );
  const [hasCompletedOnce, setHasCompletedOnce] = useState(
    Boolean(previewStage || initialCompleted)
  );
  const [cardSealed, setCardSealed] = useState(previewStage !== "peek");

  const { countA, ticket } = deal;
  const winner: CardOption = ticket < countA ? "A" : "B";
  const t = TRANSLATIONS[lang].instructions.source;
  const w = TRANSLATIONS[lang].instructions.winner;

  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  // Pause cleanly after each stage finishes so the participant advances with a click
  const handleDealReady = useCallback(() => {
    setMaxReached((prev) => (prev < 2 ? 2 : prev));
    setStageDone(true);
  }, []);

  const completedDraws = useRef<CardOption[]>([]);
  const handleDrawStageDone = useCallback((finished: 2 | 3 | 4, draws?: CardOption[]) => {
    if (finished === 2) {
      setStageDone(true);
    } else if (finished === 3) {
      setMaxReached(4);
      setStageDone(true);
    } else {
      setMaxReached(4);
      setStageDone(true);
      setHasCompletedOnce(true);
      completedDraws.current = draws ?? [];
      onCompleteRef.current?.();
    }
  }, []);

  const { scene, deck, cursor, source, destination, phase } = useDealMotion(
    deal,
    dealVersion,
    handleDealReady
  );
  const ready = Boolean(previewStage) || deal.hypothetical || phase === "ready";
  const moving = Boolean(previewStage) || deal.hypothetical || phase === "moving" || ready;
  const cardsFlipped = phase !== "showing";

  const isA = winner === "A";
  const cardHidden = previewStage === "peek" ? false : previewStage === "sealed" ? true : stage === 1 ? true : cardSealed;

  const selectExample = (side: CardOption) => {
    setExampleSide(side);
    if (side === "B") setMaxReached((prev) => (prev < 3 ? 3 : prev));
  };

  const replayStage = (target: AnimationStage, redraw = false) => {
    if (target === 2) setExampleSide("A");
    setStageDone(false);
    setCardSealed(true);
    if (target === 1) {
      setDeal((prev) =>
        redraw ? newDeal(prev.countA) : { ...prev, hypothetical: false }
      );
      setDealVersion((n) => n + 1);
      setStage(1);
      setStageRun((n) => n + 1);
      return;
    }
    setDeal((prev) => (prev.hypothetical ? prev : { ...prev, hypothetical: true }));
    setDealVersion((n) => n + 1);
    setStage(target);
    setStageRun((n) => n + 1);
  };

  const restartAll = (nextCountA = countA) => {
    setStageDone(false);
    setCardSealed(true);
    setDeal(newDeal(nextCountA));
    setDealVersion((n) => n + 1);
    setStage(1);
    setStageRun((n) => n + 1);
  };

  const switchCardBag = (card: CardOption) => {
    const nextA = card === "A" ? Math.max(countA, 1) : Math.min(countA, 9);
    setStageDone(false);
    setCardSealed(true);
    setMaxReached(4);
    setDeal(newDeal(nextA, card));
    setDealVersion((n) => n + 1);
    setStage(4);
    setStageRun((n) => n + 1);
  };

  const marker = (
    <div
      data-card-hidden={cardHidden ? "true" : undefined}
      className={`relative z-10 flex w-full max-w-[208px] flex-col items-center rounded-2xl border-2 px-4 py-3 text-center transition-all duration-300 ${
        moving
          ? cardHidden
            ? "border-slate-300 bg-slate-100/90 shadow-xs"
            : isA
              ? "border-blue-300 bg-blue-50/70 shadow-xs"
              : "border-red-300 bg-red-50/70 shadow-xs"
          : "border-transparent bg-transparent invisible"
      }`}
    >
      <span
        className={`rounded-full px-3 py-0.5 text-xs font-extrabold uppercase tracking-wide transition-colors duration-300 ${
          cardHidden
            ? "bg-slate-800 text-white"
            : isA
              ? "bg-blue-700 text-white"
              : "bg-red-700 text-white"
        }`}
      >
        {w.label}
      </span>

      <div
        ref={destination}
        data-winner-card={winner}
        className="my-2.5 aspect-[3/4] w-[64px] text-2xl sm:w-[74px] sm:text-3xl"
        aria-hidden="true"
      >
        <CardFace selected letter={winner} hiddenCard={cardHidden} />
      </div>

      <p className="text-sm font-bold leading-5 text-slate-900">{w.guessPrompt}</p>
      {cardHidden && (
        <span className="mt-1.5 inline-flex items-center gap-1 rounded-md bg-white/90 px-2.5 py-0.5 text-xs font-semibold text-slate-600 border border-slate-200">
          <EyeOff size={12} aria-hidden="true" />
          {w.hiddenNote}
        </span>
      )}

      {/* Connecting arrow pointing toward the Goal Callout (Step 1) or Active Bag (Steps 2+) */}
      <div
        className="mt-1 flex items-center justify-center text-indigo-600 transition-opacity duration-300"
        style={{
          opacity: previewStage || deal.hypothetical || ready ? 1 : 0,
        }}
        aria-hidden="true"
      >
        <ArrowRight className="hidden sm:block" size={18} strokeWidth={2.5} />
        <ArrowDown className="sm:hidden" size={18} strokeWidth={2.5} />
      </div>
    </div>
  );

  const stageIds: AnimationStage[] = [1, 2, 3, 4];
  const deckSwitchLocked = stage === 1 && !stageDone;
  const dealStatusText =
    phase === "showing"
      ? w.dealPhases.showing
      : phase === "flipping"
        ? w.dealPhases.flipping
        : phase === "shuffling"
          ? w.dealPhases.shuffling
          : phase === "picking"
            ? w.dealPhases.picking
            : phase === "chosen" || phase === "moving"
              ? w.dealPhases.moving
              : null;

  // Translucent step buttons placed outside the left (Back) and right (Next) borders of the animation box
  const instr = TRANSLATIONS[lang].instructions;
  const showPrevBtn =
    !previewStage &&
    ((stage === 1 && Boolean(onExitBack)) || (stage > 1 && stageDone));
  const showNextBtn =
    !previewStage &&
    stageDone &&
    (stage < 4 || Boolean(onExitNext));
  // Showing B unlocks sealing, even if the participant switches back to A.
  const needsExampleB = stage === 2 && maxReached < 3;
  const nextStepLabel =
    stage === 1
      ? t.progressSteps[1]
      : stage === 2
        ? (needsExampleB ? t.exampleCaseBtn("B") : t.progressSteps[2])
        : stage === 3
          ? t.progressSteps[3]
          : instr.startTour;
  const nextButtonTitle = stage < 4 ? t.nextStageBtn : instr.startTour;
  const prevButtonTitle = stage === 1 ? instr.back : t.prevStageBtn;

  return (
    <div
      ref={scene}
      className="mx-auto text-sm leading-5 text-slate-700"
      data-source-demo=""
      data-deal-phase={phase}
      data-anim-stage={stage}
      data-winner={cardHidden ? undefined : winner}
    >
      {/* Interactive Stage Switcher & Replay Controls (No progress bar) */}
      {!previewStage && (
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-2xs">
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label={t.stageNavLabel}>
            {stageIds.map((id) => {
              const label = t.progressSteps[id - 1];
              const isCurrent = stage === id;
              const isUnlocked = hasCompletedOnce || id <= maxReached;
              const isCompleted = hasCompletedOnce
                ? !isCurrent
                : (!isCurrent && id < maxReached) || (stage === 4 && id === 4 && stageDone);
              return (
                <button
                  key={id}
                  type="button"
                  disabled={!isUnlocked}
                  aria-current={isCurrent ? "step" : undefined}
                  title={isUnlocked ? t.replayStageTip : undefined}
                  onClick={() => replayStage(id)}
                  className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-bold transition-colors sm:text-sm ${
                    isCurrent
                      ? "border-indigo-700 bg-indigo-700 text-white shadow-2xs cursor-pointer"
                      : isCompleted
                        ? "border-emerald-200 bg-emerald-50 text-emerald-900 hover:bg-emerald-100 cursor-pointer"
                        : isUnlocked
                          ? "border-slate-300 bg-white text-slate-700 hover:bg-slate-100 cursor-pointer"
                          : "border-slate-200 bg-slate-100/70 text-slate-400 cursor-not-allowed"
                  }`}
                >
                  {isCompleted && <Check size={13} aria-hidden="true" />}
                  {label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => replayStage(stage)}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50/70 px-2.5 py-1 text-xs font-bold text-indigo-900 hover:bg-indigo-100 cursor-pointer sm:text-sm"
            >
              <RotateCcw size={13} aria-hidden="true" />
              {t.replayStageBtn}
            </button>
            <button
              type="button"
              onClick={() => restartAll(countA)}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer sm:text-sm"
            >
              <RotateCcw size={13} aria-hidden="true" />
              {t.replayAllBtn}
            </button>
          </div>
        </div>
      )}

      {/* Animation Box flanked outside by translucent Back (left) and Next step (right) buttons */}
      <div className="grid grid-cols-2 items-center gap-2 xl:grid-cols-[96px_minmax(0,1fr)_110px] xl:gap-3">
        {/* Outside Left: Back */}
        <div className="order-2 flex justify-start xl:order-1 xl:justify-center">
          {showPrevBtn && (
            <button
              type="button"
              onClick={() => {
                if (stage === 1) return onExitBack?.();
                if (stage === 2 && exampleSide === "B") return selectExample("A");
                replayStage((stage - 1) as AnimationStage);
                if (stage === 3) selectExample("B");
              }}
              className="inline-flex items-center gap-1.5 rounded-2xl border border-slate-300/70 bg-white/55 px-3 py-2 text-xs font-bold text-slate-800 shadow-sm backdrop-blur-xs transition hover:bg-white/95 xl:w-full xl:flex-col xl:justify-center xl:gap-1.5 xl:px-2 xl:py-4 xl:text-center sm:text-sm cursor-pointer"
            >
              <ArrowLeft size={20} aria-hidden="true" />
              <span>{prevButtonTitle}</span>
            </button>
          )}
        </div>

        {/* Center: Bordered Animation Area */}
        <div className="order-1 col-span-2 rounded-2xl border border-slate-200 bg-slate-50/35 p-2 sm:p-2.5 xl:order-2 xl:col-span-1">
          {/* 3 visual decks displayed right inside the animation canvas where attention stays */}
          <div className="mb-2.5 rounded-xl border border-indigo-200/80 bg-white px-3 py-2 shadow-2xs">
            <p className="mb-2 text-center text-xs font-bold leading-5 text-slate-800 sm:text-sm">
              {t.threeDecksLead}
            </p>
            <ThreeDecksVisual
              lang={lang}
              selectedCountA={countA}
              onSelectDeck={deckSwitchLocked ? undefined : (nextA) => restartAll(nextA)}
            />
            {stage === 1 && (
              <div className="mt-2 flex justify-center">
                {!stageDone && dealStatusText ? (
                  <span
                    role="status"
                    aria-live="polite"
                    className="inline-flex items-center gap-2 rounded-full bg-indigo-100 px-3 py-1 text-xs font-bold text-indigo-900 sm:text-sm"
                  >
                    <span className="relative flex size-2.5">
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-indigo-500 opacity-75" />
                      <span className="relative inline-flex size-2.5 rounded-full bg-indigo-700" />
                    </span>
                    {dealStatusText}
                  </span>
                ) : stageDone ? (
                  <span
                    role="status"
                    className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-900 sm:text-sm"
                  >
                    <Check size={14} aria-hidden="true" />
                    {w.dealPhases.readyHint}
                  </span>
                ) : null}
              </div>
            )}
          </div>

          {/* Step 1: 10-card starting pool — minimal copy while animating; unclipped bottom */}
          <div
            data-deal=""
            className={`relative mx-auto grid text-center transition-[grid-template-rows,opacity] duration-500 ease-out ${
              ready ? "grid-rows-[0fr] opacity-0" : "grid-rows-[1fr] opacity-100"
            }`}
            style={{
              transform: ready
                ? undefined
                : "translateY(calc(var(--spread, 1) * min(5vh, 36px)))",
            }}
          >
            <div className={ready ? "overflow-hidden" : "overflow-visible"}>
              <div className="pt-2 pb-5">
                <p className="mb-3 text-sm font-semibold text-slate-700 sm:text-base">
                  {w.explain(countA)}{" "}
                  {(phase === "chosen" || moving) && (
                    <strong className="text-indigo-800">
                      {w.result}
                    </strong>
                  )}
                </p>
                <div
                  ref={deck}
                  className="relative mx-auto grid w-full max-w-[680px] grid-cols-10"
                  data-tickets=""
                  aria-hidden="true"
                >
                  {Array.from({ length: 10 }, (_, i) => {
                    const isPick = ticket === i;
                    const letter = i < countA ? "A" : "B";
                    const cardHighlight =
                      isPick && (phase === "chosen" || phase === "moving");
                    return (
                      <div
                        key={i}
                        data-card={cardsFlipped ? "hidden" : letter}
                        className="px-0.5 sm:px-1"
                        style={{
                          opacity: moving && !isPick ? 0.25 : 1,
                        }}
                      >
                        <div
                          ref={isPick ? source : undefined}
                          className="aspect-[3/4] text-lg sm:text-xl"
                        >
                          <CardFace
                            letter={letter}
                            selected={cardHighlight}
                            hiddenCard={cardsFlipped}
                          />
                        </div>
                      </div>
                    );
                  })}
                  <div
                    ref={cursor}
                    data-picked={
                      phase === "chosen" || moving ? ticket : undefined
                    }
                    className="pointer-events-none absolute inset-y-0 left-0 w-1/10 px-0.5 sm:px-1"
                  >
                    <div className="h-full rounded-lg ring-2 ring-indigo-600 ring-offset-1" />
                  </div>
                </div>

                {/* Direct count labels aligned right below A and B cards while face-up */}
                <div className="mx-auto mt-2.5 w-full max-w-[680px]">
                  {!cardsFlipped ? (
                    <div className="grid grid-cols-10 gap-1">
                      <div
                        className="flex flex-col items-center"
                        style={{ gridColumn: `span ${countA}` }}
                      >
                        <div className="h-1.5 w-full rounded-full bg-sky-400" />
                        <span className="mt-1 inline-flex items-center rounded-md bg-sky-100 px-2 py-0.5 text-xs font-extrabold text-sky-900 sm:text-sm">
                          {w.deckCount(countA, "A")}
                        </span>
                      </div>
                      <div
                        className="flex flex-col items-center"
                        style={{ gridColumn: `span ${10 - countA}` }}
                      >
                        <div className="h-1.5 w-full rounded-full bg-rose-400" />
                        <span className="mt-1 inline-flex items-center rounded-md bg-rose-100 px-2 py-0.5 text-xs font-extrabold text-rose-900 sm:text-sm">
                          {w.deckCount(10 - countA, "B")}
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center justify-center gap-2 text-xs font-bold sm:text-sm">
                      <span className="rounded-md bg-sky-50 px-2.5 py-0.5 text-sky-900 ring-1 ring-sky-200">
                        {w.deckCount(countA, "A")}
                      </span>
                      <span className="rounded-md bg-rose-50 px-2.5 py-0.5 text-rose-900 ring-1 ring-rose-200">
                        {w.deckCount(10 - countA, "B")}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Progressive Reveal: Step 1 Card Goal -> Step 2 Bag then Meaning -> Step 3 Seal -> Step 4 Signals */}
          <SignalDraw
            exampleSide={exampleSide}
            onExampleChange={selectExample}
            lang={lang}
            winner={winner}
            stage={stage}
            stageRun={stageRun}
            ready={ready}
            movingCard={moving}
            marker={marker}
            previewStage={previewStage}
            onSealStarted={setCardSealed}
            onStageDone={handleDrawStageDone}
            onSelectBag={switchCardBag}
          />
        </div>

        {/* Outside Right: Next step */}
        <div className="order-3 flex justify-end xl:justify-center">
          {showNextBtn && (
            <button
              type="button"
              onClick={() => {
                if (needsExampleB) return selectExample("B");
                if (stage < 4) return replayStage((stage + 1) as AnimationStage);
                onExitNext?.({ countA, draws: completedDraws.current });
              }}
              className="inline-flex items-center gap-1.5 rounded-2xl border border-indigo-400/60 bg-indigo-700/75 px-3.5 py-2 text-xs font-bold text-white shadow-sm backdrop-blur-xs transition hover:bg-indigo-700/95 xl:w-full xl:flex-col xl:justify-center xl:gap-1.5 xl:px-2 xl:py-4 xl:text-center sm:text-sm cursor-pointer"
            >
              <ArrowRight size={20} aria-hidden="true" />
              <span>{nextButtonTitle}</span>
              {stage < 4 && <span className="hidden text-[11px] font-semibold leading-tight text-indigo-100 xl:block">
                {nextStepLabel}
              </span>}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

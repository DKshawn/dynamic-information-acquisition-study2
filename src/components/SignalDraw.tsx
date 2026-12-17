import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { studyCopy } from "@/lib/study-copy";
import { Eye, EyeOff } from "lucide-react";
import SignalPanel from "./SignalPanel";
import { EXPERIMENT_CONFIG } from "@/config/experiment";
import { TRANSLATIONS, type Lang } from "@/lib/i18n";
import type { CardOption } from "@/types/experiment";

const cards = ["A", "B"] as const;
const total = 10;
export const matching = Math.round(EXPERIMENT_CONFIG.signalDiagnosticity * total);

const bagX = 115;
const inspectX = 272;
const inspectY = 74;

function letterAt(bag: CardOption, i: number): CardOption {
  const countA = bag === "A" ? matching : total - matching;
  return i < countA ? "A" : "B";
}

const slot = (i: number) => ({ x: (i % 5 - 2) * 30, y: i < 5 ? 128 : 160 });

function Materials({ id }: { id: string }) {
  return (
    <defs>
      <linearGradient id={id + "canvas"}>
        <stop stopColor="#c69968" />
        <stop offset=".15" stopColor="#eac499" />
        <stop offset=".38" stopColor="#fff0d2" />
        <stop offset=".72" stopColor="#f4d9b1" />
        <stop offset=".95" stopColor="#d4a574" />
        <stop offset="1" stopColor="#b98a5b" />
      </linearGradient>
      <linearGradient id={id + "flap"} x1="0" y1="0" x2="0" y2="1">
        <stop stopColor="#e8c290" />
        <stop offset=".5" stopColor="#f4d7ad" />
        <stop offset="1" stopColor="#d8ab78" />
      </linearGradient>
      <linearGradient id={id + "lining"} x2="0" y2="1">
        <stop stopColor="#684a39" />
        <stop offset="1" stopColor="#b58762" />
      </linearGradient>
      <radialGradient id={id + "shadow"}>
        <stop stopColor="#654321" stopOpacity=".19" />
        <stop offset="1" stopColor="#654321" stopOpacity="0" />
      </radialGradient>
      {cards.map((letter) => (
        <radialGradient key={letter} id={id + letter} cx=".32" cy=".25" r=".77">
          <stop stopColor={letter === "A" ? "#659dff" : "#ff8880"} />
          <stop offset=".5" stopColor={letter === "A" ? "#2464eb" : "#ef3339"} />
          <stop offset="1" stopColor={letter === "A" ? "#183fa9" : "#ae1526"} />
        </radialGradient>
      ))}
      <clipPath id={id + "window"}>
        <rect x="-80" y="106" width="160" height="74" rx="28" />
      </clipPath>
      <marker
        id={id + "arrow"}
        viewBox="0 0 10 10"
        refX="7.5"
        refY="5"
        markerWidth="6.5"
        markerHeight="6.5"
        orient="auto"
      >
        <path d="M 0.5 1.2 L 8.8 5 L 0.5 8.8 L 2.6 5 Z" fill="#4f46e5" />
      </marker>
    </defs>
  );
}

function Ball({ id, letter }: { id: string; letter: CardOption }) {
  return (
    <>
      <circle cy="1.5" r="13.5" fill="#333541" opacity=".14" />
      <circle r="13.5" fill={`url(#${id}${letter})`} />
      <path
        d="M-9.5 -4.5 Q-7.5 -9.5 -2.8 -10.5"
        stroke="white"
        strokeWidth="1.8"
        strokeLinecap="round"
        opacity=".5"
        fill="none"
      />
      <text y="5" fontWeight="800" fontSize="14.5" textAnchor="middle" fill="white">
        {letter}
      </text>
    </>
  );
}

function SingleBag({
  id,
  side,
  cover,
  lifted,
  neutral = false,
  closedLabel,
}: {
  id: string;
  side: CardOption;
  cover: number; // 0 = open window showing balls, 1 = sealed opaque pouch
  lifted?: number;
  neutral?: boolean;
  closedLabel: string;
}) {
  const isA = side === "A";
  const ringStroke = neutral ? "#64748b" : isA ? "#2563eb" : "#dc2626";

  return (
    <g transform={`translate(${bagX} 0)`} data-bag={neutral ? "hidden" : side}>
      <ellipse
        cx="0"
        cy="140"
        rx="108"
        ry="74"
        fill={neutral ? "#cbd5e1" : isA ? "#dbeafe" : "#fee2e2"}
        opacity=".38"
      />
      <ellipse cy="196" rx="102" ry="13" fill={`url(#${id}shadow)`} />
      <g strokeLinejoin="round" strokeLinecap="round">
        <path
          d="M-46 84 Q-50 73 -64 58 Q-67 53 -59 49 Q0 35 59 49 Q67 53 64 58 Q50 73 46 84
            C72 95 100 125 96 164 Q94 192 62 194 Q0 199 -62 194 Q-94 192 -96 164 C-100 125 -72 95 -46 84Z"
          fill={`url(#${id}canvas)`}
          stroke={ringStroke}
          strokeWidth="2.4"
        />
        <ellipse
          cy="54"
          rx="59"
          ry="9.5"
          fill={`url(#${id}lining)`}
          stroke="#ffe9c4"
          strokeWidth="3"
        />
        <path
          d="M-41 65 L-31 80 L-53 98 M-16 68 L-9 80 L-21 96 M17 68 L13 80 L20 96 M44 64 L33 80 L53 99"
          stroke="#a6794d"
          opacity=".28"
          strokeWidth="4"
          fill="none"
        />
        <path
          d="M-52 79 Q0 91 52 79 M46 82 Q87 51 78 78 Q74 88 50 83 Q79 81 85 111 M52 83 Q69 93 64 103"
          fill="none"
          stroke="#926441"
          strokeWidth="4.8"
        />
        <path
          d="M-52 78 Q0 90 52 78 M46 81 Q87 50 78 77 Q74 87 50 82 Q79 80 85 110 M52 82 Q69 92 64 102"
          fill="none"
          stroke="#e8c28e"
          strokeWidth="2"
        />
        <circle cx="50" cy="82" r="5.2" fill="#b47e4e" stroke="#815c3d" />
        <rect
          x="-86"
          y="101"
          width="172"
          height="84"
          rx="34"
          fill="none"
          stroke={ringStroke}
          strokeDasharray="4 4"
          strokeWidth="1.8"
        />
        <rect
          x="-80"
          y="106"
          width="160"
          height="74"
          rx="28"
          fill="#fff9ee"
          stroke="#cfab80"
          strokeWidth="1.5"
        />
      </g>

      {/* Resting 10 balls inside the open window (hidden cleanly once sealed) */}
      <g opacity={cover < 0.98 ? 1 - cover : 0}>
        {Array.from({ length: total }, (_, i) => {
          const letter = letterAt(side, i);
          const { x, y } = slot(i);
          return (
            <g
              key={i}
              transform={`translate(${x} ${y})`}
              data-token={letter}
              visibility={lifted === i ? "hidden" : "visible"}
            >
              <Ball id={id} letter={letter} />
            </g>
          );
        })}
      </g>

      {/* Opaque cloth cover sliding shut smoothly when drawing begins */}
      {cover > 0.01 && (
        <g clipPath={`url(#${id}window)`} opacity={cover}>
          <g transform={`translate(0 ${(cover - 1) * 76})`}>
            <rect
              x="-82"
              y="104"
              width="164"
              height="78"
              rx="28"
              fill={`url(#${id}flap)`}
              stroke="#b58352"
              strokeWidth="2"
            />
            <rect
              x="-74"
              y="112"
              width="148"
              height="62"
              rx="22"
              fill="none"
              stroke="#9c6b3f"
              strokeDasharray="4 4"
              strokeWidth="1.5"
              opacity=".65"
            />
            <circle cx="0" cy="137" r="14" fill="#fff8ec" stroke="#b58352" strokeWidth="1.6" />
            <text y="143" textAnchor="middle" fontWeight="800" fontSize="17" fill="#7c4f27">
              ?
            </text>
            <text y="167" textAnchor="middle" fontWeight="700" fontSize="10.5" fill="#7c4f27">
              {closedLabel}
            </text>
          </g>
        </g>
      )}
    </g>
  );
}

export type AnimationStage = 1 | 2 | 3 | 4;

// Snappy, readable pacing per stage
const automaticDraws = 5;
const openMs = 600;
const bagReadPauseMs = 450;
const meaningHoldMs = 450;
const preSealMs = 300;
const closeMs = 700;
const postSealHoldMs = 250;
const liftMs = 180;
const arcMs = 260;
const travelMs = liftMs + arcMs;
const sendAt = travelMs + 280;
const transferMs = 300;
const returnAt = sendAt + transferMs;
const endAt = returnAt + travelMs;
const interDrawGapMs = 160;

type DrawPhase = "idle" | "lift" | "read" | "send" | "return";

function ballPose(index: number, elapsed: number) {
  const { x, y } = slot(index);
  if (elapsed < liftMs) {
    const t = elapsed / liftMs;
    const down = (1 - t) ** 2;
    return `translate(${bagX + x * 0.35 * down} ${54 + (y - 54) * 0.45 * down}) scale(${0.7 + 0.3 * t})`;
  }
  const t = Math.min(1, (elapsed - liftMs) / arcMs);
  const rise = 4 * t * (1 - t);
  return `translate(${bagX + (inspectX - bagX) * t} ${54 + (inspectY - 54) * t - 32 * rise}) scale(${1 + t * 1.15}) rotate(${16 * rise})`;
}

function randomIndex() {
  return Math.floor(Math.random() * total);
}

export default function SignalDraw({
  lang,
  winner,
  exampleSide,
  onExampleChange,
  stage: animStage,
  stageRun,
  ready,
  movingCard = false,
  marker,
  previewStage,
  onSelectBag,
  onSealStarted,
  onStageDone,
}: {
  exampleSide: CardOption;
  onExampleChange: (side: CardOption) => void;
  stage: AnimationStage;
  stageRun: number;
  ready: boolean;
  movingCard?: boolean;
  marker: ReactNode;
  lang: Lang;
  winner: CardOption;
  previewStage?: "peek" | "sealed";
  onSelectBag?: (card: CardOption) => void;
  onSealStarted?: (sealed: boolean) => void;
  onStageDone?: (finishedStage: 2 | 3 | 4, draws?: CardOption[]) => void;
}) {
  const t = TRANSLATIONS[lang].instructions.source;
  const id = useId().replace(/:/g, "");
  const stage = useRef<HTMLDivElement>(null);
  const ball = useRef<SVGGElement>(null);

  const [cover, setCover] = useState<number>(
    previewStage === "peek" ? 0 : 1
  );
  const [bagMeaningVisible, setBagMeaningVisible] = useState<boolean>(
    Boolean(previewStage)
  );
  const [manualPeek, setManualPeek] = useState<boolean>(false);
  const [indices, setIndices] = useState<number[]>(
    previewStage === "sealed" ? [0, 3, 7] : []
  );
  const [phase, setPhase] = useState<DrawPhase>("idle");
  const [drawFinished, setDrawFinished] = useState<boolean>(
    previewStage === "sealed"
  );

  const moving = phase !== "idle";
  const other: CardOption = winner === "A" ? "B" : "A";
  const percent = Math.round((100 * matching) / total);
  const index = indices.at(-1);
  const letter = index === undefined ? undefined : letterAt(winner, index);
  const shown = indices.length - (phase === "lift" || phase === "read" ? 1 : 0);
  const signals = indices.slice(0, shown).map((i, n) => ({
    step: n + 1,
    signal: letterAt(winner, i),
  }));
  const automatic =
    animStage === 4 &&
    (indices.length < automaticDraws || (indices.length === automaticDraws && moving));
  const done = previewStage === "sealed" || (animStage === 4 && drawFinished);
  const showBagScene = Boolean(previewStage) || animStage >= 2;
  const showHistoryScene = previewStage === "sealed" || animStage === 4;
  const isRevealed = previewStage === "peek" || (animStage === 4 && manualPeek && !moving);

  const callbacksRef = useRef({ onSealStarted, onStageDone });
  callbacksRef.current = { onSealStarted, onStageDone };

  // Coordinate bag cover, example inspection (Stage 2), closing (Stage 3), and hidden draws (Stage 4)
  useEffect(() => {
    if (previewStage) {
      setCover(previewStage === "sealed" ? 1 : 0);
      setBagMeaningVisible(true);
      setDrawFinished(previewStage === "sealed");
      callbacksRef.current.onSealStarted?.(previewStage === "sealed");
      return;
    }

    setManualPeek(false);

    if (animStage === 1) {
      setCover(1);
      setBagMeaningVisible(false);
      setIndices([]);
      setPhase("idle");
      setDrawFinished(false);
      callbacksRef.current.onSealStarted?.(true);
      return;
    }

    if (animStage === 2) {
      setIndices([]);
      setPhase("idle");
      setDrawFinished(false);
      setBagMeaningVisible(false);
      callbacksRef.current.onSealStarted?.(true);
      if (!ready) {
        setCover(1);
        return;
      }

      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (reduced) {
        setCover(0);
        setBagMeaningVisible(true);
        const timer = window.setTimeout(() => callbacksRef.current.onStageDone?.(2), 120);
        return () => window.clearTimeout(timer);
      }

      setCover(1);
      const start = performance.now();
      let frame = 0;
      let meaningShown = false;
      let doneReported = false;

      const tickOpen = (now: number) => {
        const elapsed = Math.max(0, now - start);
        if (elapsed < openMs) {
          const p = Math.min(1, elapsed / openMs);
          setCover(1 - p * p * (3 - 2 * p));
        } else {
          setCover(0);
          if (!meaningShown && elapsed >= openMs + bagReadPauseMs) {
            meaningShown = true;
            setBagMeaningVisible(true);
          }
          if (elapsed >= openMs + bagReadPauseMs + meaningHoldMs) {
            if (!doneReported) {
              doneReported = true;
              callbacksRef.current.onStageDone?.(2);
            }
            return;
          }
        }
        frame = requestAnimationFrame(tickOpen);
      };

      frame = requestAnimationFrame(tickOpen);
      return () => cancelAnimationFrame(frame);
    }

    if (animStage === 3) {
      setIndices([]);
      setPhase("idle");
      setDrawFinished(false);
      setBagMeaningVisible(true);
      callbacksRef.current.onSealStarted?.(true);
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (reduced) {
        setCover(1);
        const timer = window.setTimeout(() => callbacksRef.current.onStageDone?.(3), 120);
        return () => window.clearTimeout(timer);
      }

      setCover(0);
      const start = performance.now();
      let frame = 0;
      let doneReported = false;

      const tickSeal = (now: number) => {
        const elapsed = Math.max(0, now - start);
        if (elapsed < preSealMs) {
          setCover(0);
        } else if (elapsed < preSealMs + closeMs) {
          const p = Math.min(1, (elapsed - preSealMs) / closeMs);
          setCover(p * p * (3 - 2 * p));
        } else {
          setCover(1);
          if (elapsed >= preSealMs + closeMs + postSealHoldMs) {
            if (!doneReported) {
              doneReported = true;
              callbacksRef.current.onStageDone?.(3);
            }
            return;
          }
        }
        frame = requestAnimationFrame(tickSeal);
      };

      frame = requestAnimationFrame(tickSeal);
      return () => cancelAnimationFrame(frame);
    }

    // animStage === 4: card & bag stay hidden; draw 3 signals silently before allowing optional reveal
    setCover(1);
    setBagMeaningVisible(true);
    setIndices([]);
    setPhase("idle");
    setDrawFinished(false);
    callbacksRef.current.onSealStarted?.(true);
  }, [animStage, stageRun, ready, winner, previewStage]);

  function draw() {
    setManualPeek(false);
    callbacksRef.current.onSealStarted?.(true);
    setCover(1);
    const next = randomIndex();
    setIndices((prev) => [...prev, next]);
    setPhase("lift");
  }

  function toggleReveal() {
    const next = !manualPeek;
    setManualPeek(next);
    callbacksRef.current.onSealStarted?.(!next);
  }

  // Stage 4: run 3 calm signal draws, then signal stage completion
  useEffect(() => {
    if (previewStage || animStage !== 4 || !ready) return;

    if (indices.length >= automaticDraws && !moving) {
      setDrawFinished(true);
      callbacksRef.current.onStageDone?.(4, signals.map(s => s.signal));
      return;
    }

    if (!automatic || moving) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      draw();
      return;
    }

    const delay = indices.length === 0 ? 300 : interDrawGapMs;
    const timer = window.setTimeout(draw, delay);
    return () => window.clearTimeout(timer);
  }, [animStage, ready, moving, automatic, indices.length, previewStage, t]);

  useLayoutEffect(() => {
    const node = ball.current;
    if (!node || !moving || index === undefined) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (motion.matches) {
      setPhase("idle");
      return;
    }

    const start = performance.now();
    let frame: number;
    let previous: DrawPhase = "lift";
    const tick = (now: number) => {
      const ms = Math.max(0, now - start);
      if (ms >= endAt || motion.matches) {
        setPhase("idle");
        return;
      }
      const next =
        ms < travelMs
          ? "lift"
          : ms < sendAt
          ? "read"
          : ms < returnAt
          ? "send"
          : "return";
      if (next !== previous) {
        previous = next;
        setPhase(next);
      }

      node.setAttribute("transform", ballPose(index, Math.min(ms, endAt - ms)));
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [moving, index, indices.length]);

  // Animate each drawn signal landing into the SignalHistory grid below
  useLayoutEffect(() => {
    if (phase !== "send" || !ball.current) return;
    const cell = stage.current?.querySelector<HTMLElement>('.signal-grid [aria-current="step"]');
    const grid = cell?.parentElement;
    if (!cell || !grid || grid.scrollHeight > grid.clientHeight + 1) return;
    const from = ball.current.getBoundingClientRect();
    const to = cell.getBoundingClientRect();
    const dx = from.left + from.width / 2 - to.left - to.width / 2;
    const dy = from.top + from.height / 2 - to.top - to.height / 2;
    grid.style.overflow = "visible";
    cell.style.position = "relative";
    cell.style.zIndex = "2";
    const start = performance.now();
    let frame: number;
    const move = (now: number) => {
      const tProg = Math.min(1, Math.max(0, (now - start) / transferMs));
      const progress = tProg * tProg * (3 - 2 * tProg);
      const x = dx * (1 - progress * progress);
      const y = dy * (1 - progress) ** 2;
      cell.style.transform = `translate(${x}px, ${y}px) scale(${0.54 + 0.46 * progress})`;
      if (tProg < 1) frame = requestAnimationFrame(move);
    };
    move(start);
    return () => {
      cancelAnimationFrame(frame);
      grid.style.removeProperty("overflow");
      cell.style.removeProperty("position");
      cell.style.removeProperty("z-index");
      cell.style.removeProperty("transform");
    };
  }, [phase]);

  const displayedCover = manualPeek && !moving ? 0 : cover;
  const activeBagSide: CardOption = animStage <= 3 && !previewStage ? exampleSide : winner;
  const bagNeutral = animStage === 4 && !isRevealed ? true : displayedCover > 0.7;

  return (
    <div
      ref={stage}
      data-draw-phase={phase}
      data-accuracy={percent}
      inert={animStage >= 2 ? !ready : undefined}
      className="trial-board relative my-0.5 text-left [--panel-y:8px]! [--trial-gap:8px]! max-[550px]:[&_.trial-panel]:px-2! max-[380px]:[&_.signal-grid_li]:gap-0.5!"
    >
      {/* Main Stage: Always keep marker mounted (invisible before landing) so Step 1 flight measures target coordinates */}
      <div className="relative mx-auto grid w-full items-center gap-3 md:grid-cols-[160px_minmax(0,1fr)] xl:grid-cols-[204px_minmax(0,1fr)]">
        {/* Left Side: Put-Aside Secret Card (stays ? until revealed at end of Stage 4) */}
        <div className="flex justify-center">{marker}</div>

        {/* Right Side: Step 1 shows neutral Goal Callout once card lands; Steps 2+ show the Bag */}
        {!showBagScene ? (
          movingCard ? (
            <div
              data-card-goal=""
              className={`rounded-2xl border border-slate-300 bg-slate-100/80 px-5 py-4 text-slate-900 transition-all duration-500 ${
                ready ? "opacity-100 translate-y-0" : "opacity-0 translate-y-2"
              }`}
            >
              <span className="inline-block rounded-full bg-slate-800 px-3 py-0.5 text-xs font-extrabold uppercase tracking-wide text-white">
                {t.cardGoalBadge}
              </span>
              <h3 className="mt-2 text-base font-extrabold leading-snug sm:text-lg">
                {t.cardGoalTitle}
              </h3>
              <p className="mt-1.5 text-sm leading-6 text-slate-700 sm:text-[15px]">
                {t.cardGoalBody}
              </p>
            </div>
          ) : null
        ) : (
          <div
              className="relative grid items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50/60 px-3 py-2 sm:px-5 sm:py-2.5 min-[1000px]:grid-cols-[310px_minmax(0,1fr)]"
              data-bag-scene=""
            >
              {/* Single Active Bag + Ball Emergence SVG (draw/return label sits cleanly beside bag) */}
              <div className="relative mx-auto w-full max-w-[310px]">
                <svg
                  aria-hidden="true"
                  className="block w-full max-h-[178px]"
                  viewBox="0 -6 330 218"
                >
                  <Materials id={id} />
                  {moving && (
                    <path
                      d={
                        phase === "return"
                          ? `M${inspectX - 29} ${inspectY - 28} Q${(bagX + inspectX) / 2 - 7} 2 ${bagX + 7} 42`
                          : `M${bagX + 7} 42 Q${(bagX + inspectX) / 2 - 7} 2 ${inspectX - 29} ${inspectY - 28}`
                      }
                      fill="none"
                      stroke="#4f46e5"
                      strokeWidth="2.4"
                      strokeDasharray="5 5"
                      strokeLinecap="round"
                      markerEnd={`url(#${id}arrow)`}
                    />
                  )}

                  <SingleBag
                    id={id}
                    side={activeBagSide}
                    cover={displayedCover}
                    lifted={moving ? index : undefined}
                    neutral={bagNeutral}
                    closedLabel={t.bagClosedLabel}
                  />

                  {moving && index !== undefined && letter && (
                    <g ref={ball} data-drawn={letter} transform={ballPose(index, 0)}>
                      <Ball id={id} letter={letter} />
                    </g>
                  )}
                </svg>

                {moving && phase !== "send" && (
                  <span className="pointer-events-none absolute right-0.5 top-[58%] inline-flex items-center rounded-full border border-indigo-200 bg-indigo-100/95 px-2.5 py-0.5 text-xs font-bold text-indigo-900 shadow-xs">
                    {phase === "return"
                      ? t.returning
                      : phase === "lift"
                      ? t.drawing
                      : t.signal(indices.length)}
                  </span>
                )}
              </div>

              {/* Bag Meaning: Stage 2/3 explains general rule + example switcher; Stage 4 stays hidden until revealed */}
              <div
                className={`flex flex-col items-center justify-center gap-2 text-center transition-all duration-500 md:items-start md:text-left ${
                  bagMeaningVisible
                    ? "opacity-100 translate-y-0"
                    : "pointer-events-none opacity-0 translate-y-2"
                }`}
              >
                {animStage <= 3 && !previewStage ? (
                  <>
                    <div className="w-full rounded-xl border border-indigo-200 bg-indigo-50/75 px-3.5 py-2.5 text-indigo-950">
                      <div className="text-sm font-bold sm:text-base">{animStage === 3 ? t.hiddenBagTitle : t.bagRuleTitle}</div>
                      <p className="mt-1 text-xs font-medium leading-5 text-slate-800 sm:text-sm">
                        {animStage === 3 ? t.sealNote : t.bagRuleDetail(matching, total - matching, percent)}
                      </p>
                    </div>
                    {animStage === 2 && (
                      <div className="flex flex-wrap items-center justify-center gap-2 md:justify-start">
                        {cards.map((c) => (
                          <button
                            key={c}
                            type="button"
                            aria-pressed={exampleSide === c}
                            onClick={() => onExampleChange(c)}
                            className={`rounded-lg border px-3 py-1 text-xs font-bold transition-colors cursor-pointer sm:text-sm ${
                              exampleSide === c
                                ? c === "A"
                                  ? "border-blue-600 bg-blue-600 text-white"
                                  : "border-red-600 bg-red-600 text-white"
                                : "border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
                            }`}
                          >
                            {t.exampleCaseBtn(c)}
                          </button>
                        ))}
                      </div>
                    )}
                  </>
                ) : !isRevealed ? (
                  <div className="w-full rounded-xl border border-slate-300 bg-white/90 px-3.5 py-2.5 text-slate-900">
                    <div className="text-sm font-bold sm:text-base">{t.hiddenBagTitle}</div>
                    <p className="mt-1 text-xs font-medium leading-5 text-slate-700 sm:text-sm">
                      {t.hiddenBagBody(matching, total - matching, percent)}
                    </p>
                  </div>
                ) : (
                  <>
                    <div
                      className={`w-full rounded-xl border px-3.5 py-2.5 ${
                        winner === "A"
                          ? "border-blue-300 bg-blue-50/90 text-blue-950"
                          : "border-red-300 bg-red-50/90 text-red-950"
                      }`}
                    >
                      <p className="mb-1 text-xs font-medium">{studyCopy[lang].demoLabel}</p>
                      <div className="text-sm font-bold sm:text-base">{t.caseTitle(winner)}</div>
                      <div className="text-base font-bold">{matching} ÷ {total} = {percent}%</div>
                      <div className="mt-1 text-sm font-bold leading-5 sm:text-base">
                        {t.bagMixShort(percent, winner, other, matching, total - matching)}
                      </div>
                    </div>
                    <p className="text-xs font-medium text-slate-600 sm:text-sm">
                      {t.bagSymmetricRule(other, percent, matching, total - matching)}
                    </p>
                  </>
                )}

                {done && (
                  <div className="flex flex-wrap items-center justify-center gap-2 pt-0.5 md:justify-start">
                    <button
                      type="button"
                      onClick={toggleReveal}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      {manualPeek ? (
                        <>
                          <EyeOff size={15} aria-hidden="true" />
                          {t.peekCloseBtn}
                        </>
                      ) : (
                        <>
                          <Eye size={15} aria-hidden="true" />
                          {t.peekOpenBtn}
                        </>
                      )}
                    </button>

                    {isRevealed && (
                      <button
                        type="button"
                        onClick={() => onSelectBag?.(other)}
                        className={`rounded-lg border px-3 py-1.5 text-sm font-semibold cursor-pointer ${
                          other === "A"
                            ? "border-blue-200 bg-blue-50 text-blue-900 hover:bg-blue-100"
                            : "border-red-200 bg-red-50 text-red-900 hover:bg-red-100"
                        }`}
                      >
                        {t.switchBtn(other)}
                      </button>
                    )}
                  </div>
                )}
              </div>

              <span className="sr-only" aria-live="polite">
                {!moving && letter && t.announce(indices.length, letter)}
              </span>
            </div>
          )}
        </div>

      {/* Signal History Panel (revealed ONLY at Stage 4 so Stage 1-3 stay clean & uncluttered) */}
      {showHistoryScene && (
        <div data-history-scene="">
          <SignalPanel
            lang={lang}
            signals={signals}
            accuracy={`${percent}%`}
            guided
            clue=""
          >
            {null}
          </SignalPanel>

          {/* Detailed explanation cards reveal cleanly side-by-side ONLY AFTER Stage 4 draws finish */}
          {done && (
            <div className="mx-auto mt-1.5 grid gap-2 text-left md:grid-cols-2">
              <div className="rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-sm leading-5 text-indigo-950">
                <span className="mr-2 inline-block rounded-full bg-indigo-700 px-2 py-0.5 text-xs font-bold text-white align-baseline">
                  {t.coreRuleBadge}
                </span>
                <span className="font-medium">{t.coreRuleText}</span>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm leading-5 text-slate-700">
                <strong className="text-slate-900">{t.takeawayTitle}</strong>{" "}
                {t.takeawayBody(matching, total - matching, percent)}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

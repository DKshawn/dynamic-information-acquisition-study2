"use client";

import { memo, useLayoutEffect, useRef, useState } from "react";
import { ArrowDown } from "lucide-react";
import { TRANSLATIONS, type Lang } from "@/lib/i18n";
import type { ObservedSignalEvent } from "@/types/experiment";

// Isolate long histories from the live countdown's frequent renders.
export default memo(function SignalHistory({ signals, lang, feedback, clue }: {
  signals: Pick<ObservedSignalEvent, "step" | "signal">[];
  lang: Lang;
  feedback: boolean;
  clue?: string;
}) {
  const t = TRANSLATIONS[lang].trial;
  const list = useRef<HTMLOListElement>(null);
  const [overflow, setOverflow] = useState(false);
  const [following, setFollowing] = useState(true);

  useLayoutEffect(() => {
    const node = list.current;
    if (!node) return;
    const update = () => {
      const scrollable = node.scrollHeight > node.clientHeight + 1;
      setOverflow(scrollable);
      if (!scrollable) setFollowing(true);
      if (following) node.scrollTop = node.scrollHeight;
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(node);
    return () => observer.disconnect();
  }, [signals.length, following]);

  return (
    <>
      <ol ref={list} className="signal-grid" aria-label={t.signalHistory}
        onScroll={(e) => {
          const node = e.currentTarget;
          setFollowing(node.scrollHeight - node.clientHeight - node.scrollTop <= 2);
        }}>
        {signals.map(({ step, signal }) => {
          const isA = signal === "A";
          return (
            <li
              key={step}
              aria-current={step === signals.length ? "step" : undefined}
              className={
                isA
                  ? "border-blue-200/80 bg-white text-blue-700"
                  : "border-red-200/80 bg-white text-red-700"
              }
            >
              <span className="text-[11px] font-bold text-slate-500">#{step}</span>
              <span
                className={`inline-flex size-6.5 shrink-0 items-center justify-center rounded-full text-sm font-extrabold text-white shadow-xs sm:size-7 ${
                  isA
                    ? "bg-[radial-gradient(circle_at_32%_25%,#659dff_0%,#2464eb_55%,#183fa9_100%)]"
                    : "bg-[radial-gradient(circle_at_32%_25%,#ff8880_0%,#ef3339_55%,#ae1526_100%)]"
                }`}
              >
                {signal}
              </span>
            </li>
          );
        })}
      </ol>
      <div className={`mt-2 flex ${clue ? "min-h-6" : "h-6"} items-center justify-center text-center text-sm leading-5 text-slate-600 sm:text-[15px]`}>
        {!following ? (
          <button type="button" onClick={() => setFollowing(true)}
            className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-3 py-1 font-semibold text-indigo-800 hover:bg-indigo-50">
            <ArrowDown size={14} aria-hidden="true" />{t.showLatest}
          </button>
        ) : overflow ? t.scrollHistory : feedback ? t.signalHistory : clue ?? (signals.length === 0 ? t.zeroSignals : t.signalOrder)}
      </div>
    </>
  );
});

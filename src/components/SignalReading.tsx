import { useState } from "react";
import { TRANSLATIONS, type Lang } from "@/lib/i18n";
import type { CardOption } from "@/types/experiment";
import { DeckPips } from "./SignalSource";

// The same example is applied to both starts. No live evidence or slider data is used.
const examples = [
  { key: "one", signals: ["A"] },
  { key: "pair", signals: ["A", "B"] },
  { key: "mixed", signals: ["A", "A", "B"] },
] as const;

export function SignalSequence({ signals }: { signals: readonly CardOption[] }) {
  return (
    <span className="inline-flex flex-wrap items-center gap-1.5 align-middle">
      <span className="sr-only">{signals.join(", ")}</span>
      {signals.map((letter, i) => (
        <span aria-hidden="true" key={i}
          className={`inline-flex h-9 min-w-10 items-center justify-center gap-1 rounded-lg border px-1 sm:min-w-11 ${letter === "A"
            ? "border-blue-200 bg-blue-50 text-blue-800"
            : "border-red-200 bg-red-50 text-red-800"}`}>
          <span className="text-[11px] font-normal">#{i + 1}</span>
          <strong className="text-base">{letter}</strong>
        </span>
      ))}
    </span>
  );
}

type Example = (typeof examples)[number]["key"];

export default function SignalReading({ lang, initial = "one" }: { lang: Lang; initial?: Example }) {
  const t = TRANSLATIONS[lang].instructions.reading;
  const [example, setExample] = useState<Example>(initial);
  const [meaning, strongAStart, equalStart, strongBStart] = t[example];
  const [strongABadge, equalBadge, strongBBadge] = t.badges[example];
  const rows = [
    { b: 20, badge: strongABadge, text: strongAStart },
    { b: 50, badge: equalBadge, text: equalStart },
    { b: 80, badge: strongBBadge, text: strongBStart },
  ] as const;
  return (
    <div className="mx-auto max-w-4xl text-center text-base leading-6 text-slate-700">
      <p className="text-balance text-base font-medium leading-7 text-slate-800 sm:text-[17px]">{t.lead}</p>
      <div role="group" aria-label={t.example} className="mt-4">
        <p className="mb-2.5 text-sm font-bold text-indigo-900 sm:text-base">{t.example}</p>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 sm:gap-3">
          {examples.map(({ key, signals }) => (
            <button
              type="button"
              key={key}
              onClick={() => setExample(key)}
              aria-pressed={example === key}
              className="flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2.5 transition hover:border-indigo-300 hover:bg-slate-50 aria-pressed:border-indigo-700 aria-pressed:bg-indigo-50/40 aria-pressed:ring-2 aria-pressed:ring-indigo-300/60"
            >
              <SignalSequence signals={signals} />
              <span className="text-xs font-bold text-slate-700 sm:text-sm">
                {t.tabLabels[key]}
              </span>
            </button>
          ))}
        </div>
      </div>
      <div aria-live="polite" aria-atomic="true">
        <p className="my-3 flex min-h-12 items-center justify-center rounded-xl border border-indigo-200/80 bg-indigo-50 px-4 py-2 text-balance text-sm font-semibold leading-6 text-indigo-950 sm:text-base">
          {meaning}
        </p>
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white text-left">
          <div className="grid grid-cols-1 gap-2 bg-slate-50 px-4 py-2 text-xs font-bold uppercase tracking-wide text-slate-600 sm:grid-cols-[minmax(220px,1fr)_2fr] sm:gap-4 sm:text-sm">
            <p>{t.start}</p>
            <p>{t.result}</p>
          </div>
          {rows.map(({ b, badge, text }) => {
            const countA = (100 - b) / 10;
            const isNeutral = example === "pair";
            const isALeading = example !== "pair" && b <= 50;
            return (
              <div
                key={b}
                className="grid grid-cols-1 items-center gap-3 border-t border-slate-200 px-4 py-3 sm:grid-cols-[minmax(220px,1fr)_2fr] sm:gap-4"
              >
                <div className="max-w-60 text-sm font-semibold tabular-nums sm:text-base">
                  <DeckPips countA={countA} className="mb-2 mt-0" />
                  <div className="flex justify-between gap-2 text-xs sm:text-sm">
                    <span className="text-blue-800">A {100 - b}%</span>
                    <span className="text-red-800">B {b}%</span>
                  </div>
                  <div aria-hidden="true" className="mt-1 h-2.5 overflow-hidden rounded-full bg-red-600">
                    <div className="h-full bg-blue-600" style={{ width: `${100 - b}%` }} />
                  </div>
                </div>
                <div className="space-y-1">
                  <span
                    className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-extrabold sm:text-sm ${
                      isNeutral
                        ? "bg-slate-100 text-slate-800"
                        : isALeading
                          ? "bg-blue-100 text-blue-900"
                          : "bg-red-100 text-red-900"
                    }`}
                  >
                    → {badge}
                  </span>
                  <p className="text-sm font-medium leading-6 text-slate-800 sm:text-base">
                    {text}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
      <p className="mt-3.5 text-balance text-sm font-medium text-slate-700 sm:text-base">
        {t.takeaway}
      </p>
    </div>
  );
}

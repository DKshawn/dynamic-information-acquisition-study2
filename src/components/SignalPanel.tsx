import type { ReactNode } from "react";
import { TRANSLATIONS, type Lang } from "@/lib/i18n";
import type { ObservedSignalEvent } from "@/types/experiment";
import SignalHistory from "./SignalHistory";

interface SignalPanelProps {
  lang: Lang;
  signals: Pick<ObservedSignalEvent, "step" | "signal">[];
  accuracy: string;
  children: ReactNode;
  feedback?: boolean;
  guided?: boolean;
  inert?: boolean;
  clue?: string;
}

// Both the trial and the bag demonstration use the same signal display.
// The caller supplies the control for its own signal timing.
export default function SignalPanel({
  lang, signals, accuracy, children, feedback = false, guided, inert, clue,
}: SignalPanelProps) {
  const t = TRANSLATIONS[lang].trial;
  return (
    <section data-tour="signals" className="trial-panel" aria-label={t.signalsTitle} inert={inert}>
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
        <h3 className="trial-label">{!guided && "③ "}{t.signalsTitle}</h3>

        <div data-tour="mode" className="flex h-11 w-60 max-w-[32vw] items-center justify-center text-center">
          {children}
        </div>

        <div className="flex flex-col items-end justify-end gap-x-2 text-right min-[600px]:flex-row min-[600px]:items-center">
          <span className="text-balance text-sm font-semibold leading-5 text-slate-700 md:text-[15px]">{t.signalAccuracy}</span>
          <strong data-signal-accuracy="" className="text-xl text-slate-900">{accuracy}</strong>
        </div>
      </div>

      <SignalHistory lang={lang} signals={signals} feedback={feedback} clue={clue} />
    </section>
  );
}

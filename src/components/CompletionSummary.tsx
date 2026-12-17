"use client";

import React from "react";
import { pilotCopy } from "@/lib/pilot-copy";
import { formatMoney, Lang, TRANSLATIONS } from "@/lib/i18n";
import { PayoutSummary, PlatformSource } from "@/types/experiment";

interface CompletionSummaryProps {
  lang: Lang;
  participantId: string;
  externalId: string;
  platform: PlatformSource;
  payout: PayoutSummary;
  completionUrl?: string;
  preview?: boolean;
}

export default function CompletionSummary({
  lang,
  participantId,
  externalId,
  platform,
  payout, completionUrl, preview = false,
}: CompletionSummaryProps) {
  const t = TRANSLATIONS[lang].completion;
  const showProlificButton = platform === "prolific" && (completionUrl || preview);

  return (
    <div className="mx-auto max-w-3xl rounded-2xl border border-slate-200 bg-white p-8 shadow-sm space-y-6">
      <div className="text-center space-y-2 border-b border-slate-100 pb-5">
        <span className="inline-block rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold uppercase tracking-wider text-emerald-800">
          {t.badge}
        </span>
        <h1 className="text-2xl font-extrabold text-slate-900">{t.title}</h1>
        <p className="text-sm text-slate-600">
          {t.participantId} <code>{externalId}</code> | {t.sessionRef}{" "}
          <code className="text-xs">{participantId.slice(0, 8)}</code>
        </p>
      </div>

      <div className="space-y-3 text-base">
        <div className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3.5 border border-slate-200">
          <span className="font-medium text-slate-700">{t.basePay}</span>
          <span className="font-bold text-slate-900">
            {formatMoney(payout.basePay, lang)}
          </span>
        </div>

        <div className="rounded-xl bg-slate-50 px-4 py-3.5 border border-slate-200 space-y-1">
          <div className="flex items-center justify-between">
            <span className="font-medium text-slate-700">
              {t.choiceBonusTitle(payout.choiceTrialIndex)}
            </span>
            <span className="font-bold text-slate-900">
              {formatMoney(payout.choiceBonus, lang)}
            </span>
          </div>
          <p className="text-sm text-slate-500">
            {t.choiceBonusSub(
              payout.choiceTrialChosenCard,
              payout.choiceTrialTrueState,
              payout.choiceTrialSignalsCount,
              formatMoney(payout.choiceTrialStake, lang)
            )}
          </p>
        </div>

        <div className="rounded-xl bg-slate-50 px-4 py-3.5 border border-slate-200 space-y-1">
          <div className="flex items-center justify-between">
            <span className="font-medium text-slate-700">
              {payout.beliefIncentiveArm === "incentivized"
                ? t.beliefBonusIncTitle(payout.beliefTrialIndex ?? 1)
                : t.beliefBonusFlatTitle}
            </span>
            <span className="font-bold text-slate-900">
              {formatMoney(payout.beliefBonus, lang)}
            </span>
          </div>
          {payout.beliefIncentiveArm === "incentivized" &&
            payout.beliefReportAtEval != null && (
              <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                <span className="text-slate-600">
                  {t.beliefBonusSub(Math.round(payout.beliefReportAtEval * 100))}
                </span>
                <span className={payout.beliefBonus > 0 ? "font-semibold text-emerald-800" : "font-medium text-slate-700"}>
                  {t.beliefOutcome(payout.beliefBonus > 0)}
                </span>
              </div>
            )}
        </div>

        <div className="flex items-center justify-between rounded-xl bg-slate-900 px-5 py-4 text-white">
          <span className="text-lg font-bold">{t.totalEarnings}</span>
          <span className="text-2xl font-extrabold">
            {formatMoney(payout.totalPay, lang)}
          </span>
        </div>
      </div>

      {platform === "prolific" && (payout.choiceBonus > 0 || payout.beliefBonus > 0) && (
        <section className="rounded-xl bg-indigo-50 px-4 py-3 text-sm leading-6 text-indigo-950">
          <h2 className="font-semibold">{pilotCopy[lang].bonusTimingTitle}</h2>
          <p>{pilotCopy[lang].bonusTiming}</p>
        </section>
      )}

      {showProlificButton ? (
        <div className="pt-2 text-center">
          <p className="mb-3 text-slate-700">{pilotCopy[lang].saved}</p>
          <a
            href={preview ? undefined : completionUrl}
            aria-disabled={preview || undefined}
            className="inline-block rounded-xl bg-emerald-600 px-6 py-3.5 text-base font-bold text-white hover:bg-emerald-700"
          >
            {t.returnProlific}
          </a>
        </div>
      ) : (
        <div className="rounded-xl border border-blue-200 bg-blue-50 p-4 text-center text-base text-blue-950">
          {platform === "prolific" ? pilotCopy[lang].missing : t.savedNote(participantId.slice(0, 8))}
        </div>
      )}
    </div>
  );
}

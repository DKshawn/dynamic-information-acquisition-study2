"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { EXPERIMENT_CONFIG } from "@/config/experiment";
import { formatMoney, Lang, TRANSLATIONS } from "@/lib/i18n";
import {
  BeliefIncentiveArm,
  ClientTrial,
  PayoutSummary,
  PlatformSource,
} from "@/types/experiment";
import InstructionWalkthrough from "@/components/InstructionWalkthrough";
import TrialRunner from "@/components/TrialRunner";
import CompletionSummary from "@/components/CompletionSummary";

type Phase =
  | "welcome"
  | "instructions"
  | "practice"
  | "practice_done"
  | "main"
  | "complete";

function ExperimentContent() {
  const searchParams = useSearchParams();
  const prolificPid = searchParams.get("PROLIFIC_PID");
  const urlPid = searchParams.get("pid");
  const studyId = searchParams.get("STUDY_ID");
  const sessionId = searchParams.get("SESSION_ID");
  const armOverride = searchParams.get("arm");
  const urlLang = searchParams.get("lang");
  // The local guide preview never opens a participant session or submits a quiz.
  const previewGuide = process.env.NODE_ENV === "development" && searchParams.get("preview") === "guide";

  const detectedPlatform: PlatformSource = prolificPid
    ? "prolific"
    : urlPid
    ? "lab"
    : "direct";

  const [lang, setLang] = useState<Lang>(urlLang === "ja" ? "ja" : "en");
  const [phase, setPhase] = useState<Phase>(previewGuide ? "instructions" : "welcome");
  const [externalId, setExternalId] = useState<string>(
    prolificPid || urlPid || ""
  );
  const [consentChecked, setConsentChecked] = useState(false);
  const [starting, setStarting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [participantId, setParticipantId] = useState<string>("");
  const [beliefIncentiveArm, setBeliefIncentiveArm] =
    useState<BeliefIncentiveArm>("incentivized");
  const [storageMode, setStorageMode] = useState<string>("");
  const [practiceTrials, setPracticeTrials] = useState<ClientTrial[]>([]);
  const [mainTrials, setMainTrials] = useState<ClientTrial[]>([]);
  const [currentIdx, setCurrentIdx] = useState<number>(0);
  const [payoutSummary, setPayoutSummary] = useState<PayoutSummary | null>(
    null
  );
  const [completing, setCompleting] = useState(false);

  useEffect(() => {
    if (previewGuide) {
      setLang(urlLang === "ja" ? "ja" : "en");
      return;
    }
    if (urlLang === "ja" || urlLang === "en") {
      setLang(urlLang);
      window.localStorage.setItem("dia_lang", urlLang);
    } else {
      const saved = window.localStorage.getItem("dia_lang");
      if (saved === "ja" || saved === "en") {
        setLang(saved);
      }
    }
  }, [urlLang, previewGuide]);

  useEffect(() => {
    if (prolificPid) setExternalId(prolificPid);
    else if (urlPid) setExternalId(urlPid);
  }, [prolificPid, urlPid]);

  const handleLangChange = (nextLang: Lang) => {
    setLang(nextLang);
    if (!previewGuide) window.localStorage.setItem("dia_lang", nextLang);
  };

  const t = TRANSLATIONS[lang];

  const handleStart = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!externalId.trim()) {
      setErrorMsg(t.welcome.errMissingId);
      return;
    }
    if (!consentChecked) {
      setErrorMsg(t.welcome.errMissingConsent);
      return;
    }

    setErrorMsg(null);
    setStarting(true);
    try {
      const res = await fetch("/api/session/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          externalId: externalId.trim(),
          platform: detectedPlatform,
          language: lang,
          studyId,
          sessionId,
          armOverride,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || t.welcome.errStartFallback);

      const allTrials: ClientTrial[] = data.trials;
      setParticipantId(data.participantId);
      setBeliefIncentiveArm(data.beliefIncentiveArm);
      setStorageMode(data.storageMode);
      setPracticeTrials(allTrials.filter((tr) => tr.isPractice));
      setMainTrials(allTrials.filter((tr) => !tr.isPractice));
      setCurrentIdx(0);
      setPhase("instructions");
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : t.welcome.errStartFallback
      );
    } finally {
      setStarting(false);
    }
  };

  const handleQuizComplete = async (quizAttempts: number) => {
    await fetch("/api/session/quiz", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ participantId, quizAttempts }),
    });
    setCurrentIdx(0);
    setPhase("practice");
  };

  const handleTrialFinished = async () => {
    if (phase === "practice") {
      if (currentIdx + 1 < practiceTrials.length) {
        setCurrentIdx((i) => i + 1);
      } else {
        setCurrentIdx(0);
        setPhase("practice_done");
      }
      return;
    }

    if (phase === "main") {
      if (currentIdx + 1 < mainTrials.length) {
        setCurrentIdx((i) => i + 1);
      } else {
        setCompleting(true);
        try {
          const res = await fetch("/api/session/complete", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ participantId }),
          });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error || "Failed to finalize payout");
          setPayoutSummary(data.payoutSummary);
          setPhase("complete");
        } catch (err) {
          setErrorMsg(
            err instanceof Error ? err.message : "Error finalizing payout."
          );
        } finally {
          setCompleting(false);
        }
      }
    }
  };

  const inRound = phase === "practice" || phase === "main";

  return (
    <main lang={lang} className={inRound ? "min-h-screen trial-page" :
      phase === "instructions" ? "min-h-screen px-4 py-2 [&>div:first-child]:mb-2" : "min-h-screen py-8 px-4"}>
      <div className="mx-auto max-w-4xl mb-4 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
        <span className="font-medium text-slate-600">{t.studyTitle}</span>
        <div className="flex items-center gap-3">
          {previewGuide && <span className="font-semibold text-indigo-800">{t.instructions.preview}</span>}
          {storageMode === "local_preview" && (
            <span className="rounded bg-amber-100 px-2 py-0.5 font-semibold text-amber-800">
              {t.localPreviewBadge}
            </span>
          )}
          {/* Top-right Language Switcher */}
          <div
            role="group"
            aria-label="Language switcher"
            className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 shadow-2xs"
          >
            <button
              type="button"
              onClick={() => handleLangChange("en")}
              className={`rounded-md px-2.5 py-1 text-xs font-bold transition-colors ${
                lang === "en"
                  ? "bg-slate-900 text-white"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => handleLangChange("ja")}
              className={`rounded-md px-2.5 py-1 text-xs font-bold transition-colors ${
                lang === "ja"
                  ? "bg-slate-900 text-white"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              日本語
            </button>
          </div>
        </div>
      </div>

      {phase === "welcome" && (
        <div className="mx-auto max-w-2xl rounded-2xl border border-slate-200 bg-white p-8 shadow-sm space-y-6">
          <div className="space-y-2 border-b border-slate-100 pb-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              {t.welcome.eyebrow}
            </p>
            <h1 className="text-2xl font-extrabold text-slate-900">
              {t.studyTitle}
            </h1>
            <p className="text-sm text-slate-600">
              {t.welcome.durationPrefix}{" "}
              <strong>{t.welcome.durationVal}</strong> | {t.welcome.basePayLabel}{" "}
              <strong>{formatMoney(EXPERIMENT_CONFIG.basePay, lang)}</strong>{" "}
              {t.welcome.plusBonuses}
            </p>
          </div>

          <div className="rounded-xl bg-slate-50 p-4 text-sm text-slate-700 border border-slate-200 space-y-2">
            <h2 className="font-bold text-slate-900">
              {t.welcome.consentTitle}
            </h2>
            <p>{t.welcome.consentP1}</p>
            <p>{t.welcome.consentP2}</p>
          </div>

          <form onSubmit={handleStart} className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-slate-800 mb-1">
                {prolificPid
                  ? t.welcome.prolificIdLabel
                  : t.welcome.participantIdLabel}
              </label>
              <input
                type="text"
                value={externalId}
                readOnly={Boolean(prolificPid)}
                onChange={(e) => setExternalId(e.target.value)}
                placeholder={t.welcome.participantIdPlaceholder}
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-slate-900 focus:outline-none read-only:bg-slate-100"
              />
            </div>

            <label className="flex items-start gap-2.5 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={consentChecked}
                onChange={(e) => setConsentChecked(e.target.checked)}
                className="mt-1"
              />
              <span>{t.welcome.consentCheck}</span>
            </label>

            {errorMsg && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700">
                {errorMsg}
              </div>
            )}

            <button
              type="submit"
              disabled={starting}
              className="w-full rounded-xl bg-slate-900 px-6 py-3 text-sm font-bold text-white hover:bg-slate-800 disabled:opacity-50"
            >
              {starting ? t.welcome.preparingBtn : t.welcome.startBtn}
            </button>
          </form>
        </div>
      )}

      {phase === "instructions" && (
        <InstructionWalkthrough
          lang={lang}
          practiceCount={previewGuide ? EXPERIMENT_CONFIG.practiceTrialsCount : practiceTrials.length}
          mainCount={previewGuide ? 12 * EXPERIMENT_CONFIG.conditionMatchedReps : mainTrials.length}
          beliefIncentiveArm={previewGuide
            ? armOverride === "no_incentive" ? "no_incentive" : "incentivized"
            : beliefIncentiveArm}
          onComplete={previewGuide ? undefined : handleQuizComplete}
        />
      )}

      {phase === "practice" && practiceTrials[currentIdx] && (
        <TrialRunner
          lang={lang}
          participantId={participantId}
          beliefIncentiveArm={beliefIncentiveArm}
          trial={practiceTrials[currentIdx]}
          totalInBlock={practiceTrials.length}
          onTrialFinished={handleTrialFinished}
        />
      )}

      {phase === "practice_done" && (
        <div className="mx-auto max-w-xl rounded-2xl border border-slate-200 bg-white p-8 shadow-sm space-y-6">
          <div className="space-y-2 text-center border-b border-slate-100 pb-5">
            <span className="inline-block rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold uppercase tracking-wider text-emerald-800">
              {t.practiceTransition.badge}
            </span>
            <h2 className="text-2xl font-extrabold text-slate-900">
              {t.practiceTransition.title}
            </h2>
          </div>

          <div className="space-y-3 text-sm leading-relaxed text-slate-700">
            <p>{t.practiceTransition.body1(mainTrials.length)}</p>
            <p>{t.practiceTransition.body2}</p>
          </div>

          <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 space-y-2 text-sm text-emerald-950">
            <div className="flex items-start gap-2">
              <span className="font-extrabold text-emerald-700">✓</span>
              <span>{t.practiceTransition.bullet1}</span>
            </div>
            <div className="flex items-start gap-2">
              <span className="font-extrabold text-emerald-700">✓</span>
              <span>{t.practiceTransition.bullet2}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setCurrentIdx(0);
              setPhase("main");
            }}
            className="w-full rounded-xl bg-slate-900 px-6 py-3.5 text-base font-bold text-white hover:bg-slate-800 cursor-pointer"
          >
            {t.practiceTransition.startMainBtn}
          </button>
        </div>
      )}

      {phase === "main" && mainTrials[currentIdx] && !completing && (
        <TrialRunner
          lang={lang}
          participantId={participantId}
          beliefIncentiveArm={beliefIncentiveArm}
          trial={mainTrials[currentIdx]}
          totalInBlock={mainTrials.length}
          onTrialFinished={handleTrialFinished}
        />
      )}

      {completing && (
        <div className="mx-auto max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <p className="text-base font-bold text-slate-900">
            {t.completion.calculatingTitle}
          </p>
          <p className="mt-1 text-sm text-slate-500">
            {t.completion.calculatingSub}
          </p>
        </div>
      )}

      {phase === "complete" && payoutSummary && (
        <CompletionSummary
          lang={lang}
          participantId={participantId}
          externalId={externalId}
          platform={detectedPlatform}
          payout={payoutSummary}
        />
      )}
    </main>
  );
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center text-sm text-slate-500">
          Loading...
        </div>
      }
    >
      <ExperimentContent />
    </Suspense>
  );
}

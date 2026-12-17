"use client";

import React, { Suspense, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { EXPERIMENT_CONFIG, MAIN_ROUNDS } from "@/config/experiment";
import { makeQuizOrder, fixedQuizOrder } from "@/lib/session";
import { studyCopy } from "@/lib/study-copy";
import { pilotCopy } from "@/lib/pilot-copy";
import { persistParticipant, cached, journalKey, pendingKey, postJson, remember, type Pending } from "@/lib/client-session";
import { generateTrialPlan } from "@/lib/bayesian";
import { formatMoney, Lang, parseLang, TRANSLATIONS } from "@/lib/i18n";
import {
  BeliefIncentiveArm,
  ClientTrial,
  PayoutSummary, QuizResponse,
  PlatformSource,
} from "@/types/experiment";
import InstructionWalkthrough from "@/components/InstructionWalkthrough";
import TrialRunner, { SavingChoice, type ScheduledRound } from "@/components/TrialRunner";
import CompletionSummary from "@/components/CompletionSummary";

type Phase =
  | "welcome"
  | "returned"
  | "instructions"
  | "practice_intro"
  | "practice"
  | "practice_done"
  | "main"
  | "settling"
  | "complete";

function ExperimentContent() {
  const searchParams = useSearchParams();
  const prolificPid = searchParams.get("PROLIFIC_PID");
  const urlPid = searchParams.get("pid");
  const studyId = searchParams.get("STUDY_ID");
  const sessionId = searchParams.get("SESSION_ID");
  const armOverride = searchParams.get("arm");
  const stakeOverride = searchParams.get("stakes");
  const urlLang = searchParams.get("lang");
  // Development preview runs in memory without a participant session.
  const previewGuide = process.env.NODE_ENV === "development" && searchParams.get("preview") === "guide";

  const prolific = searchParams.has("PROLIFIC_PID") || EXPERIMENT_CONFIG.platformMode === "prolific";
  const invalidLink = prolific && !previewGuide && [prolificPid, studyId, sessionId].some(
    id => !id || !/^[a-zA-Z0-9_-]{1,128}$/.test(id)
  );
  const detectedPlatform: PlatformSource = prolific
    ? "prolific"
    : urlPid
    ? "lab"
    : "direct";

  const [lang, setLang] = useState<Lang>(parseLang(urlLang));
  const [legacyBsr, setLegacyBsr] = useState(false);
  const [phase, setPhase] = useState<Phase>(previewGuide && searchParams.get("step") !== "welcome" ? "instructions" : "welcome");
  const [externalId, setExternalId] = useState<string>(
    prolificPid || urlPid || ""
  );
  const [consentChecked, setConsentChecked] = useState(false);
  const [starting, setStarting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [participantId, setParticipantId] = useState<string>("");
  const [beliefIncentiveArm, setBeliefIncentiveArm] =
    useState<BeliefIncentiveArm>(previewGuide && armOverride === "no_incentive" ? "no_incentive" : "incentivized");
  const [storageMode, setStorageMode] = useState<string>("");
  const [rounds, setRounds] = useState<ScheduledRound[]>(() => {
    if (!previewGuide) return [];
    const menu = stakeOverride === "higher" ? "higher" : "lower";
    return generateTrialPlan(String(Math.random()), menu).map(({ trueState, ...trial }) => ({
      trial, previewWinner: trueState,
    }));
  });
  const practiceTrials = rounds.filter(({ trial }) => trial.isPractice);
  const mainTrials = rounds.filter(({ trial }) => !trial.isPractice);
  const [currentIdx, setCurrentIdx] = useState<number>(0);
  const [payoutSummary, setPayoutSummary] = useState<PayoutSummary | null>(
    null
  );
  const [completing, setCompleting] = useState(false);
  const [counts, setCounts] = useState({ practice: EXPERIMENT_CONFIG.practiceTrialsCount, main: MAIN_ROUNDS });
  const [quizOrder, setQuizOrder] = useState(fixedQuizOrder);
  const [responses, setResponses] = useState<QuizResponse[]>([]);
  const langs = useRef<Lang[]>([]);
  const pilot = pilotCopy[lang];
  const [completionUrl, setCompletionUrl] = useState<string>();
  const sessionKey = prolific && !previewGuide
    ? "dia:prolific:" + JSON.stringify([studyId, prolificPid, sessionId])
    : "dia:v2:" + searchParams.toString();
  const [access, setAccess] = useState<"checking" | "open" | "busy">(
    prolific && !previewGuide ? "checking" : "open"
  );
  useEffect(() => {
    if (!prolific || previewGuide || invalidLink || !navigator.locks) {
      setAccess("open");
      return;
    }
    let closed = false;
    let unlock: (() => void) | undefined;
    void navigator.locks.request(sessionKey, { ifAvailable: true }, lock => {
      if (closed) return;
      setAccess(lock ? "open" : "busy");
      if (lock) return new Promise<void>(resolve => { unlock = resolve; });
    }).catch(() => { if (!closed) setAccess("open"); });
    return () => { closed = true; unlock?.(); };
  }, [sessionKey, prolific, previewGuide, invalidLink]);
  const mounted = useRef(false);
  const copy = studyCopy[lang];

  useEffect(() => {
    if (previewGuide) {
      const key = sessionKey + ":preview-order";
      const order = cached<typeof fixedQuizOrder>(key) ?? makeQuizOrder(n => Math.floor(Math.random() * n));
      remember(key, order);
      setQuizOrder(order);
      setLang(parseLang(urlLang));
      return;
    }
    if (prolific) {
      setLang(parseLang(urlLang));
      return;
    }
    if (urlLang === "en" || urlLang === "ja" || urlLang === "zh") {
      setLang(urlLang);
      window.localStorage.setItem("dia_lang", urlLang);
    } else {
      const saved = window.localStorage.getItem("dia_lang");
      if (saved === "en" || saved === "ja" || saved === "zh") {
        setLang(saved);
      }
    }
  }, [urlLang, previewGuide, prolific]);

  useEffect(() => {
    if (prolificPid) setExternalId(prolificPid);
    else if (urlPid) setExternalId(urlPid);
  }, [prolificPid, urlPid]);

  const handleLangChange = (nextLang: Lang) => {
    if (participantId || starting) return;
    if (nextLang !== lang) {
      if (!langs.current.length) langs.current.push(lang);
      langs.current.push(nextLang);
    }
    setLang(nextLang);
    if (!previewGuide) window.localStorage.setItem("dia_lang", nextLang);
  };

  const t = TRANSLATIONS[lang];

  async function settle(id: string) {
    setPhase("settling");
    setCompleting(true);
    setErrorMsg(null);
    try {
      const res = await postJson("/api/session/complete", { participantId: id });
      if (!res.ok) throw Error();
      const data = await res.json();
      if (!data.payoutSummary) throw Error();
      setCompletionUrl(data.completionUrl);
      setPayoutSummary(data.payoutSummary);
      setPhase("complete");
    } catch {
      setErrorMsg(copy.saved);
    } finally {
      setCompleting(false);
    }
  }

  type Entry = { externalId: string; nonce: string; language: Lang };
  async function enter(entry: Entry) {
    setStarting(true);
    setErrorMsg(null);
    const ui = studyCopy[entry.language];
    try {
      const res = await postJson("/api/session/start", {
        ...entry, platform: detectedPlatform, studyId, sessionId, armOverride, stakeOverride,
        width: window.innerWidth, height: window.innerHeight,
        languages: langs.current.length ? langs.current : [entry.language],
      });
      if (res.status === 409) {
        remember(sessionKey);
        setErrorMsg(ui.duplicate);
        return;
      }
      if (!res.ok) throw Error();
      const data = await res.json();
      setLegacyBsr(data.legacyBsr === true);
      const id: string = data.participantId;
      if (prolific) persistParticipant(id);
      setLang(data.language);
      setParticipantId(id);
      setBeliefIncentiveArm(data.beliefIncentiveArm);
      setStorageMode(data.storageMode);
      setCounts({ practice: data.practiceCount, main: data.mainCount });
      setQuizOrder(data.quizOrder ?? fixedQuizOrder);
      setResponses(data.responses);
      if (data.quizStopped) {
        setPhase("returned");
        return;
      }
      if (data.payoutSummary) {
        setCompletionUrl(data.completionUrl);
        setPayoutSummary(data.payoutSummary);
        setPhase("complete");
        return;
      }
      // When an acknowledgement was lost, replay that exact request before advancing.
      const pending = cached<Pending>(pendingKey(id));
      const current: ClientTrial | null = pending?.trial ?? data.trial;
      if (!current) return await settle(id);
      setRounds([{ trial: current, participantId: id }]);
      if (!data.quizPassed) setPhase("instructions");
      else if (current.isPractice) setPhase(current.trialIndex === 1 && !pending &&
        !cached(journalKey(id, current)) && !cached("dia:practice:" + id)
        ? "practice_intro" : "practice");
      else setPhase(current.trialIndex === 1 && !pending && !cached("dia:main:" + id)
        ? "practice_done" : "main");
    } catch {
      setErrorMsg(ui.offline);
    } finally {
      setStarting(false);
    }
  }

  useEffect(() => {
    if (mounted.current || previewGuide || invalidLink || access !== "open") return;
    mounted.current = true;
    const entry = cached<Entry>(sessionKey);
    if (entry && (prolific || performance.getEntriesByType("navigation").some(e =>
      (e as PerformanceNavigationTiming).type === "reload"))) {
      setLang(entry.language);
      setExternalId(entry.externalId);
      setConsentChecked(true);
      void enter(entry);
    }
  }, [access]);

  const handleStart = async (e: React.FormEvent) => {
    e.preventDefault();
    if (starting || invalidLink || access !== "open") return;
    const id = externalId.trim();
    if (!id || !consentChecked) {
      setErrorMsg(id ? t.welcome.errMissingConsent : t.welcome.errMissingId);
      return;
    }
    if (previewGuide) {
      setPhase("instructions");
      return;
    }
    const existing = cached<Entry>(sessionKey);
    const entry = existing?.externalId === id ? existing :
      { externalId: id, language: lang, nonce: crypto.randomUUID() };
    remember(sessionKey, entry);
    await enter(entry);
  };

  async function handleAnswer(question: string, answer: number, sequence: number) {
    if (previewGuide) return;
    const res = await postJson("/api/session/quiz", { participantId, question, answer, sequence });
    if (!res.ok) throw Error();
    const data = await res.json();
    if (data.stopped) setPhase("returned");
    return Boolean(data.passed);
  }

  const handleTrialFinished = async (next?: ClientTrial | null) => {
    if (previewGuide) {
      const total = phase === "practice" ? practiceTrials.length : mainTrials.length;
      if (currentIdx + 1 < total) setCurrentIdx(i => i + 1);
      else {
        setCurrentIdx(0);
        setPhase(phase === "practice" ? "practice_done" : "complete");
      }
      return;
    }
    if (!next) return settle(participantId);
    setRounds([{ participantId, trial: next }]);
    if (phase === "practice" && !next.isPractice) setPhase("practice_done");
  };

  const enteringPractice = phase === "practice_intro";
  const transitionHeading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (phase !== "practice_intro" && phase !== "practice_done") return;
    window.scrollTo(0, 0);
    transitionHeading.current?.focus({ preventScroll: true });
  }, [phase]);

  if (previewGuide && searchParams.get("step") === "saving") {
    return <SavingChoice lang={lang} />;
  }

  if (previewGuide && searchParams.get("step") === "completion") {
    const inc = beliefIncentiveArm === "incentivized";
    const early = searchParams.get("fallback") === "1";
    const won = searchParams.get("won") !== "0";
    const bonus = inc ? (won ? EXPERIMENT_CONFIG.beliefBonusAmount : 0) : EXPERIMENT_CONFIG.noIncentiveFlatBonus;
    return (
      <main lang={lang} className="min-h-screen px-4 py-6">
        <p className="mb-3 text-center text-sm font-semibold text-indigo-700">{t.instructions.preview}</p>
        <CompletionSummary preview lang={lang} platform="prolific" participantId="PREVIEW" externalId="DEMO"
          payout={{
            basePay: EXPERIMENT_CONFIG.basePay, choiceTrialIndex: 10, choiceTrialChosenCard: "A",
            choiceTrialTrueState: "A", choiceTrialCorrect: true, choiceTrialSignalsCount: 0,
            choiceTrialStake: 6, choiceTrialSignalCostTotal: null, choiceBonus: 6,
            beliefIncentiveArm, beliefTrialIndex: inc ? 4 : null, beliefEvalTimeMs: null,
            bsrTargetStep: inc ? 3 : undefined, bsrUsedFallback: inc && early,
            beliefReportAtEval: inc ? 0.7 : null, beliefTrialTrueState: inc ? "B" : null,
            bsrScore: inc ? 0.91 : null, bsrRandomDraw: inc ? (won ? 0.42 : 0.95) : null,
            beliefBonus: bonus, totalPay: EXPERIMENT_CONFIG.basePay + 6 + bonus,
          }}
        />
      </main>
    );
  }

  const inRound = phase === "practice" || phase === "main";
  const currentBlock = phase === "practice" ? practiceTrials : mainTrials;

  return (
    <main lang={lang} className={inRound ? "min-h-screen trial-page" :
      phase === "instructions" ? "min-h-screen px-4 py-2 [&>div:first-child]:mb-2" : "min-h-screen py-8 px-4"}>
      <div className="mx-auto max-w-[1104px] mb-4 flex flex-wrap items-center justify-between gap-3 text-sm text-slate-500">
        <span className="font-semibold text-slate-700">{t.studyTitle}</span>
        <div className="flex items-center gap-3">
          {previewGuide && <span className="font-semibold text-indigo-800">{t.instructions.preview}</span>}
          {storageMode === "local_preview" && (
            <span className="rounded bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
              {t.localPreviewBadge}
            </span>
          )}
          {/* Top-right Language Switcher */}
          {!participantId && !prolific && <div
            role="group"
            aria-label="Language switcher"
            className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 shadow-2xs"
          >
            {([
              { id: "en", label: "EN" },
              { id: "zh", label: "中文" },
              { id: "ja", label: "日本語" },
            ] as const).map(({ id, label }) => (
              <button
                key={id}
                type="button"
                onClick={() => handleLangChange(id)}
                className={`rounded-md px-2.5 py-1 text-xs font-bold transition-colors ${
                  lang === id
                    ? "bg-slate-900 text-white"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {label}
              </button>
            ))}
          </div>}
        </div>
      </div>

      {phase === "returned" && (
        <section role="status" className="mx-auto mt-10 max-w-xl rounded-2xl border border-slate-200 bg-white p-7 shadow-sm">
          <h1 className="text-xl font-bold text-slate-900">{pilot.stop}</h1>
          <p className="mt-3 text-slate-700">{pilot.reason}</p>
          <p className="mt-5 rounded-xl bg-indigo-50 p-4 font-medium leading-6 text-indigo-950">{pilot.action}</p>
        </section>
      )}

      {phase === "welcome" && (
        <div className="mx-auto max-w-3xl rounded-2xl border border-slate-200 bg-white p-8 shadow-sm space-y-6">
          <div className="space-y-2 border-b border-slate-100 pb-4">
            <p className="text-sm font-semibold uppercase tracking-wider text-slate-500">
              {t.welcome.eyebrow}
            </p>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
              {t.studyTitle}
            </h1>
            <p className="text-base text-slate-600">
              {t.welcome.durationPrefix}{" "}
              <strong>{t.welcome.durationVal}</strong> | {t.welcome.basePayLabel}{" "}
              <strong>{formatMoney(EXPERIMENT_CONFIG.basePay, lang)}</strong>{" "}
              {t.welcome.plusBonuses}
            </p>
          </div>

          <div className="rounded-xl bg-slate-50 p-5 text-base leading-relaxed text-slate-700 border border-slate-200 space-y-2.5">
            <h2 className="text-lg font-bold text-slate-900">
              {t.welcome.consentTitle}
            </h2>
            <p className="font-semibold">{t.instructions.rounds(counts.practice, counts.main)}</p>
            <p>{t.welcome.consentP1}</p>
            <p>{t.welcome.consentP2}</p>
            <p>
              <strong className="font-semibold">{copy.keepOpen}</strong>{" "}
              {prolific ? pilot.tab : copy.languageAndCurrency}
            </p>
            {prolific && <p className="font-medium">{pilot.limit}</p>}
          </div>

          {invalidLink || access === "busy" ? (
            <p role="alert" className="rounded-xl bg-amber-50 p-4 text-amber-900">
              {invalidLink ? pilot.link : pilot.busy}
            </p>
          ) : <form onSubmit={handleStart} className="space-y-4">
            <div>
              <label className="block text-base font-semibold text-slate-800 mb-1.5">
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
                className="w-full rounded-lg border border-slate-300 px-4 py-3 text-base text-slate-900 focus:border-slate-900 focus:outline-none read-only:bg-slate-100"
              />
            </div>

            <label className="flex items-start gap-2.5 text-base text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={consentChecked}
                onChange={(e) => setConsentChecked(e.target.checked)}
                className="mt-1.5 size-4"
              />
              <span>{t.welcome.consentCheck}</span>
            </label>

            {errorMsg && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-base text-red-700">
                {errorMsg}
              </div>
            )}

            <button
              type="submit"
              disabled={starting || access !== "open"}
              className="w-full rounded-xl bg-slate-900 px-6 py-3.5 text-base font-bold text-white hover:bg-slate-800 disabled:opacity-50"
            >
              {starting ? t.welcome.preparingBtn : t.welcome.startBtn}
            </button>
          </form>}
        </div>
      )}

      {phase === "instructions" && (
        <InstructionWalkthrough
          lang={lang}
          beliefIncentiveArm={beliefIncentiveArm}
          stakeArm={practiceTrials[0]?.trial.stakeArm ?? "lower"}
          quizOrder={quizOrder}
          prolific={prolific}
          legacyBsr={legacyBsr}
          previewBonus={previewGuide && searchParams.get("step") === "bonus"}
          previewQuiz={previewGuide && searchParams.get("step") === "quiz"}
          onStop={() => setPhase("returned")}
          initial={responses}
          onAnswer={handleAnswer}
          onComplete={() => { setCurrentIdx(0); setPhase("practice_intro"); }}
        />
      )}

      {inRound && !completing && currentBlock[currentIdx] && (
        <TrialRunner
          key={`${phase}-${currentBlock[currentIdx].trial.trialIndex}`}
          lang={lang}
          {...currentBlock[currentIdx]}
          beliefIncentiveArm={beliefIncentiveArm}
          totalInBlock={phase === "practice" ? counts.practice : counts.main}
          practiceOverview={phase === "practice" && currentBlock[currentIdx].trial.trialIndex === 1
            ? t.instructions.rounds(counts.practice, counts.main)
            : undefined}
          onTrialFinished={handleTrialFinished}
        />
      )}

      {(enteringPractice || phase === "practice_done") && (
        <section aria-labelledby="next-stage" className="mx-auto mt-8 max-w-2xl space-y-6 rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm sm:p-8">
          <span className="inline-block rounded-full bg-emerald-100 px-4 py-1.5 text-sm font-bold text-emerald-800">
            ✓ {enteringPractice ? t.practiceIntro.badge : t.practiceTransition.badge}
          </span>
          <h2 id="next-stage" ref={transitionHeading} tabIndex={-1}
            className="text-balance text-3xl font-extrabold text-slate-900 outline-none">
            {enteringPractice ? t.practiceIntro.title(counts.practice) : t.practiceTransition.title}
          </h2>
          <div className={`rounded-xl border p-4 text-lg font-semibold leading-7 ${enteringPractice
            ? "border-amber-200 bg-amber-50 text-amber-950"
            : "border-emerald-200 bg-emerald-50 text-emerald-950"}`}>
            {enteringPractice ? t.practiceIntro.notice
              : previewGuide ? t.instructions.preview : t.practiceTransition.bullet1}
          </div>
          <p className="text-balance text-base leading-7 text-slate-700">
            {enteringPractice ? t.practiceIntro.body(counts.main) : t.practiceTransition.body1(counts.main)}
          </p>
          <button
            type="button"
            onClick={() => {
              setCurrentIdx(0);
              const next = enteringPractice ? "practice" : "main";
              if (participantId) remember(`dia:${next}:${participantId}`, true);
              setPhase(next);
            }}
            className="w-full cursor-pointer rounded-xl bg-slate-900 px-6 py-4 text-lg font-bold text-white hover:bg-slate-800"
          >
            {enteringPractice ? t.practiceIntro.button : t.practiceTransition.startMainBtn}
          </button>
        </section>
      )}

      {phase === "complete" && previewGuide && (
        <div className="mx-auto max-w-md space-y-4 rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <h2 className="text-2xl font-bold">{t.instructions.previewComplete}</h2>
          <p className="text-sm text-slate-600">{t.instructions.preview}</p>
          <button type="button" onClick={() => window.location.reload()}
            className="cursor-pointer rounded-xl bg-slate-900 px-6 py-3 text-sm font-bold text-white">
            {t.instructions.restartPreview}
          </button>
        </div>
      )}

      {phase === "settling" && !completing && (
        <section className="mx-auto max-w-md rounded-xl bg-white p-6 text-center">
          <p role="alert">{copy.saved}</p>
          <button className="mt-4 rounded-xl bg-indigo-700 px-6 py-3 font-bold text-white"
            onClick={() => settle(participantId)}>{copy.retry}</button>
        </section>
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
          completionUrl={completionUrl}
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

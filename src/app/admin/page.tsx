"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { formatMoney } from "@/lib/i18n";
import { Download } from "lucide-react";
import type { RecordedTrialEvent } from "@/types/experiment";
import type { listInspectorData } from "@/lib/storage";

type ExportPayload = Awaited<ReturnType<typeof listInspectorData>>;

const csvFiles = [
  ["participants", "Assignment, quiz answers, viewport, BSR sampling rule, target, fallback, report, score and draw"],
  ["trials", "Saved rounds, conditions, choices and bonus selections"],
  ["trial_events", "Signals, clicks, pauses and saves, including unfinished attempts"],
  ["trial_schedule", "All assigned rounds, including rounds never started"],
  ["signals", "One row per signal shown, with arrival time and posterior"],
  ["slider_events", "Every probability click, including unchanged reports"],
  ["committed_revisions", "Changes to the effective forecast, with time and signal step"],
] as const;

export default function AdminPage() {
  const [studyId, setStudyId] = useState("");
  const [bonusError, setBonusError] = useState("");
  const [exporting, setExporting] = useState(false);
  async function downloadBonuses() {
    setExporting(true);
    setBonusError("");
    try {
      const res = await fetch("/api/export?format=csv&table=prolific_bonus&study_id=" +
        encodeURIComponent(studyId.trim()), { cache: "no-store" });
      if (!res.ok) return setBonusError((await res.json()).error);
      const url = URL.createObjectURL(await res.blob());
      const link = document.createElement("a");
      link.href = url;
      link.download = "prolific_bonus.csv";
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
    } catch {
      setBonusError("Download failed. Check your connection and try again.");
    } finally {
      setExporting(false);
    }
  }
  const [tokenInput, setTokenInput] = useState<string>("");
  const [needsAuth, setNeedsAuth] = useState(false);
  const [data, setData] = useState<ExportPayload | null>(null);
  const [trialEvents, setTrialEvents] = useState<RecordedTrialEvent[]>([]);
  const [eventError, setEventError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loggingIn, setLoggingIn] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    setEventError(null);
    try {
      const res = await fetch("/api/export?view=inspector", { cache: "no-store" });
      if (res.status === 401) {
        setNeedsAuth(true);
        setData(null);
        return;
      }
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to load data");
      setNeedsAuth(false);
      setData(json);

      try {
        const eventRes = await fetch("/api/export?table=trial_events&limit=30", { cache: "no-store" });
        const eventData = await eventRes.json();
        if (!eventRes.ok) throw new Error(eventData.error || "Error loading trial events");
        setTrialEvents(eventData.events);
      } catch (err) {
        setTrialEvents([]);
        setEventError(err instanceof Error ? err.message : "Error loading trial events");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error loading data");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = tokenInput.trim();
    if (!cleaned) {
      setError("Please enter ADMIN_TOKEN.");
      return;
    }
    setLoggingIn(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: cleaned }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Invalid admin token.");
        return;
      }
      setTokenInput("");
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed.");
    } finally {
      setLoggingIn(false);
    }
  };

  const handleSignOut = async () => {
    await fetch("/api/admin/login", { method: "DELETE" });
    setData(null);
    setTrialEvents([]);
    setNeedsAuth(true);
    setError(null);
  };

  const externalIds = new Map(data?.participants.map((participant) => (
    [participant.id, participant.externalId]
  )));

  return (
    <main className="min-h-screen py-8 px-6 max-w-6xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Experiment Data Inspector
          </h1>
          <p className="text-sm text-slate-600">
            Storage backend:{" "}
            <strong className="text-slate-900">
              {data?.storageMode === "supabase"
                ? "Supabase (PostgreSQL)"
                : data
                ? "Local Preview (.local-data/)"
                : "Protected"}
            </strong>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/"
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            ← Back to Study
          </Link>
          {data && !needsAuth && (
            <>
              <button
                type="button"
                onClick={() => loadData()}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Refresh
              </button>
              <button
                type="button"
                onClick={handleSignOut}
                className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-100 cursor-pointer"
              >
                Sign Out
              </button>
            </>
          )}
        </div>
      </div>

      {needsAuth && (
        <form
          onSubmit={handleAuthSubmit}
          className="mx-auto max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4"
        >
          <h2 className="text-lg font-bold text-slate-900">
            Admin Token Required
          </h2>
          <p className="text-xs text-slate-600">
            Enter your <code>ADMIN_TOKEN</code> to view participant data and
            download CSV exports.
          </p>
          <input
            type="password"
            value={tokenInput}
            onChange={(e) => setTokenInput(e.target.value)}
            placeholder="Paste ADMIN_TOKEN"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
          />
          {error && <p className="text-xs font-semibold text-red-600">{error}</p>}
          <button
            type="submit"
            disabled={loggingIn}
            className="w-full rounded-lg bg-slate-900 px-4 py-2 text-sm font-bold text-white hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
          >
            {loggingIn ? "Verifying..." : "Unlock Inspector"}
          </button>
        </form>
      )}

      {loading && (
        <p className="text-sm text-slate-500">Loading recorded sessions...</p>
      )}
      {!needsAuth && error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {data && (
        <>
          <div className="grid grid-cols-3 gap-4">
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-xs font-semibold uppercase text-slate-500">
                Participants
              </p>
              <p className="text-2xl font-extrabold text-slate-900">
                {data.participants.length}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-xs font-semibold uppercase text-slate-500">
                Completed Sessions
              </p>
              <p className="text-2xl font-extrabold text-slate-900">
                {data.participants.filter((p) => p.completedAt).length}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-xs font-semibold uppercase text-slate-500">
                Saved Trials (Practice + Main)
              </p>
              <p className="text-2xl font-extrabold text-slate-900">
                {data.trialCount}
              </p>
            </div>
          </div>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
            <div>
              <h2 className="text-base font-bold text-slate-900">CSV downloads</h2>
              <p className="mt-1 text-sm text-slate-600">
                Each download includes all available records. The 30-row preview limit applies only to this page.
              </p>
            </div>
            <div className="grid gap-2 md:grid-cols-2">
              {csvFiles.map(([name, detail]) => (
                <a
                  key={name}
                  href={`/api/export?format=csv&table=${name}`}
                  aria-label={`Download ${name}.csv`}
                  className="flex items-center gap-3 rounded-xl border border-slate-200 px-3 py-2.5 hover:border-indigo-400 hover:bg-indigo-50 focus-visible:outline-indigo-600"
                >
                  <Download className="shrink-0 text-indigo-700" size={18} aria-hidden="true" />
                  <span>
                    <span className="block text-sm font-semibold text-indigo-800">{name}.csv</span>
                    <span className="block text-xs text-slate-600">{detail}</span>
                  </span>
                </a>
              ))}
            </div>
            <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-4">
              <h3 className="font-semibold text-slate-900">Prolific bonus payments · USD</h3>
              <p className="mt-1 text-sm text-slate-700">Completed submissions with a positive bonus only. Includes card and bar bonuses, excludes base pay.</p>
              <div className="my-3 flex flex-wrap gap-2">
                <input aria-label="Prolific Study ID" placeholder="Prolific Study ID" value={studyId}
                  onChange={e => { setStudyId(e.target.value); setBonusError(""); }}
                  className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm" />
                <button disabled={!studyId.trim() || exporting} onClick={downloadBonuses}
                  className="inline-flex items-center gap-2 rounded-lg bg-indigo-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">
                  <Download size={17} />{exporting ? "Preparing…" : "Download prolific_bonus.csv"}
                </button>
              </div>
              {bonusError && <p role="alert" className="mb-2 text-sm font-medium text-red-800">{bonusError}</p>}
              <p className="text-xs text-slate-600">Match submission IDs against Prolific and remove previews and previous payments. Paste rows without the header into Bulk bonus payment. Downloading does not send or track payments.</p>
            </div>
            <p className="text-xs text-slate-600">
              Forecasts and posteriors refer to Card B. Elapsed times are in milliseconds. Payouts are in USD.
              BSR fields are blank for fixed bonuses and unsettled sessions.
            </p>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
            <h2 className="text-base font-bold text-slate-900">Recent Trial Events</h2>
            {eventError ? (
              <p className="text-sm text-red-700">{eventError}</p>
            ) : trialEvents.length === 0 ? (
              <p className="text-sm text-slate-500">No trial events recorded yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 text-slate-500 uppercase">
                    <tr>
                      <th className="py-2 pr-3">Participant</th>
                      <th className="py-2 pr-3">Round</th>
                      <th className="py-2 pr-3">Event #</th>
                      <th className="py-2 pr-3">Event</th>
                      <th className="py-2 pr-3">Card</th>
                      <th className="py-2 pr-3">Signal Step</th>
                      <th className="py-2 pr-3">Elapsed (ms)</th>
                      <th className="py-2 pr-3">Active (ms)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {trialEvents.map((event) => (
                      <tr key={`${event.participantId}-${event.isPractice}-${event.trialIndex}-${event.attemptId}-${event.sequence}`}>
                        <td className="py-2 pr-3 font-mono">
                          {externalIds.get(event.participantId) ?? event.participantId.slice(0, 8)}
                        </td>
                        <td className="py-2 pr-3">{event.isPractice ? "P" : "M"}{event.trialIndex}</td>
                        <td className="py-2 pr-3">{event.sequence}</td>
                        <td className="py-2 pr-3 font-mono">{event.eventType}</td>
                        <td className="py-2 pr-3">{event.card ?? "—"}</td>
                        <td className="py-2 pr-3">{event.signalStep}</td>
                        <td className="py-2 pr-3">{event.elapsedTimeMs}</td>
                        <td className="py-2 pr-3">{event.activeTimeMs}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
            <h2 className="text-base font-bold text-slate-900">
              Participants
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 text-slate-500 uppercase">
                  <tr>
                    <th className="py-2 pr-3">External ID</th>
                    <th className="py-2 pr-3">Platform</th>
                    <th className="py-2 pr-3">Lang</th>
                    <th className="py-2 pr-3">Forecast</th>
                    <th className="py-2 pr-3">Stakes</th>
                    <th className="py-2 pr-3">Quiz Att.</th>
                    <th className="py-2 pr-3">Status</th>
                    <th className="py-2 pr-3">Total Pay</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.participants.map((p) => (
                    <tr key={p.id}>
                      <td className="py-2 pr-3 font-mono font-semibold">
                        {p.externalId}
                      </td>
                      <td className="py-2 pr-3">{p.platform}</td>
                      <td className="py-2 pr-3">{p.language ?? "en"}</td>
                      <td className="py-2 pr-3">{p.beliefIncentiveArm}</td>
                      <td className="py-2 pr-3">{p.stakeArm ?? "Legacy"}</td>
                      <td className="py-2 pr-3">{p.quizAttempts}</td>
                      <td className="py-2 pr-3">
                        {p.completedAt ? (
                          <span className="rounded bg-emerald-100 px-2 py-0.5 text-emerald-800 font-semibold">
                            Completed
                          </span>
                        ) : (
                          <span className="rounded bg-amber-100 px-2 py-0.5 text-amber-800 font-semibold">
                            In Progress
                          </span>
                        )}
                      </td>
                      <td className="py-2 pr-3 font-semibold">
                        {p.totalPay != null
                          ? p.language === "ja"
                            ? `$${p.totalPay.toFixed(2)} (${formatMoney(p.totalPay, "ja")})`
                            : `$${p.totalPay.toFixed(2)}`
                          : "—"}
                      </td>
                    </tr>
                  ))}
                  {data.participants.length === 0 && (
                    <tr>
                      <td colSpan={7} className="py-4 text-center text-slate-400">
                        No participants recorded yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
            <h2 className="text-base font-bold text-slate-900">
              Recent Trials (Latest 30)
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 text-slate-500 uppercase">
                  <tr>
                    <th className="py-2 pr-3">Type</th>
                    <th className="py-2 pr-3">Cond</th>
                    <th className="py-2 pr-3">Supply</th>
                    <th className="py-2 pr-3">Prior B</th>
                    <th className="py-2 pr-3">Stake</th>
                    <th className="py-2 pr-3">Signals</th>
                    <th className="py-2 pr-3">Revisions</th>
                    <th className="py-2 pr-3">Final Report</th>
                    <th className="py-2 pr-3">Chosen / True</th>
                    <th className="py-2 pr-3">RT (s)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.trials.map((t, idx) => (
                    <tr key={`${t.participantId}-${t.isPractice}-${t.trialIndex}-${idx}`}>
                      <td className="py-2 pr-3">
                        {t.isPractice ? `P${t.trialIndex}` : `M${t.trialIndex}`}
                      </td>
                      <td className="py-2 pr-3 font-mono">
                        {t.conditionId} (Set {t.repSet})
                      </td>
                      <td className="py-2 pr-3">{t.supplyMode}</td>
                      <td className="py-2 pr-3">{t.priorB.toFixed(2)}</td>
                      <td className="py-2 pr-3">${t.stakeAmount.toFixed(2)}</td>
                      <td className="py-2 pr-3">{t.signalsObservedCount}</td>
                      <td className="py-2 pr-3">{t.revisionCount}</td>
                      <td className="py-2 pr-3">
                        {Math.round(t.finalReport * 100)}%
                      </td>
                      <td className="py-2 pr-3">
                        {t.chosenCard} / {t.trueState}{" "}
                        {t.isCorrect ? "✓" : "✗"}
                      </td>
                      <td className="py-2 pr-3">
                        {(t.stoppingTimeMs / 1000).toFixed(2)}
                      </td>
                    </tr>
                  ))}
                  {data.trials.length === 0 && (
                    <tr>
                      <td colSpan={10} className="py-4 text-center text-slate-400">
                        No trials saved yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </main>
  );
}

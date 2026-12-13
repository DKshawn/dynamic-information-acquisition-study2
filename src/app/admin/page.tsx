"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ParticipantRecord, RecordedTrialEvent, SavedTrialRecord } from "@/types/experiment";

interface ExportPayload {
  storageMode: "supabase" | "local_preview";
  participants: ParticipantRecord[];
  trials: SavedTrialRecord[];
}

export default function AdminPage() {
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
      const res = await fetch("/api/export", { cache: "no-store" });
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
          {!needsAuth && (
            <>
              <button
                type="button"
                onClick={() => loadData()}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Refresh
              </button>
              <a
                href="/api/export?format=csv&table=participants"
                className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
              >
                Download participants.csv
              </a>
              <a
                href="/api/export?format=csv&table=trials"
                className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
              >
                Download trials.csv
              </a>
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
                {data.trials.length}
              </p>
            </div>
          </div>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-base font-bold text-slate-900">Recent Trial Events</h2>
              <a
                href="/api/export?format=csv&table=trial_events"
                className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
              >
                Download trial_events.csv
              </a>
            </div>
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
                    <th className="py-2 pr-3">Arm</th>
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
                        {p.payoutSummary
                          ? p.language === "ja"
                            ? `$${p.payoutSummary.totalPay.toFixed(2)} (¥${Math.round(
                                p.payoutSummary.totalPay * 150
                              ).toLocaleString("en-US")})`
                            : `$${p.payoutSummary.totalPay.toFixed(2)}`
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
                  {data.trials
                    .slice(-30)
                    .reverse()
                    .map((t, idx) => (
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
                        <td className="py-2 pr-3">{t.committedRevisions.length}</td>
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

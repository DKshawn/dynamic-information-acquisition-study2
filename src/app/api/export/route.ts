import { NextRequest, NextResponse } from "next/server";
import { authorizeAdminRequest } from "@/lib/admin-auth";
import { listAllExportData, listTrialEvents } from "@/lib/storage";

function toCsvCell(val: unknown): string {
  let s =
    val === null || val === undefined
      ? ""
      : typeof val === "object"
      ? JSON.stringify(val)
      : String(val);

  // Neutralize spreadsheet formula injection on string cells
  if (typeof val === "string" && /^[=+\-@\t\r]/.test(s)) {
    s = `'${s}`;
  }

  if (s.includes(",") || s.includes('"') || s.includes("\n") || s.includes("\r")) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export async function GET(req: NextRequest) {
  try {
    const auth = authorizeAdminRequest(req);
    if (!auth.ok) {
      return NextResponse.json(
        { error: auth.error },
        { status: auth.status, headers: { "Cache-Control": "no-store" } }
      );
    }

    const format = req.nextUrl.searchParams.get("format") || "json";
    const table = req.nextUrl.searchParams.get("table") || "trials";

    if (table === "trial_events") {
      const requestedLimit = req.nextUrl.searchParams.get("limit");
      const limit = requestedLimit === null ? undefined : Number(requestedLimit);
      if (limit !== undefined && (!Number.isInteger(limit) || limit < 1 || limit > 500)) {
        return NextResponse.json({ error: "Invalid event limit" }, { status: 400 });
      }
      const events = await listTrialEvents(limit);
      if (format !== "csv") {
        return NextResponse.json({ events }, { headers: { "Cache-Control": "no-store" } });
      }

      const headers = [
        "participant_id", "trial_index", "is_practice", "attempt_id", "sequence",
        "event_type", "elapsed_time_ms", "active_time_ms", "signal_step",
        "card", "page_persisted", "received_at",
      ];
      const rows = events.map((event) => [
        event.participantId, event.trialIndex, event.isPractice, event.attemptId,
        event.sequence, event.eventType, event.elapsedTimeMs, event.activeTimeMs,
        event.signalStep, event.card, event.pagePersisted, event.receivedAt,
      ].map(toCsvCell).join(","));
      return new NextResponse([headers.join(","), ...rows].join("\n"), {
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": 'attachment; filename="trial_events.csv"',
          "Cache-Control": "no-store",
        },
      });
    }

    const data = await listAllExportData();

    if (format === "csv") {
      if (table === "participants") {
        const headers = [
          "id",
          "external_id",
          "platform",
          "language",
          "study_id",
          "session_id",
          "belief_incentive_arm",
          "quiz_attempts",
          "completed_at",
          "base_pay",
          "choice_bonus",
          "belief_bonus",
          "total_pay",
          "created_at",
        ];
        const rows = data.participants.map((p) =>
          [
            p.id,
            p.externalId,
            p.platform,
            p.language ?? "en",
            p.studyId,
            p.sessionId,
            p.beliefIncentiveArm,
            p.quizAttempts,
            p.completedAt,
            p.payoutSummary?.basePay ?? "",
            p.payoutSummary?.choiceBonus ?? "",
            p.payoutSummary?.beliefBonus ?? "",
            p.payoutSummary?.totalPay ?? "",
            p.createdAt,
          ]
            .map(toCsvCell)
            .join(",")
        );
        const csv = [headers.join(","), ...rows].join("\n");
        return new NextResponse(csv, {
          headers: {
            "Content-Type": "text/csv; charset=utf-8",
            "Content-Disposition": 'attachment; filename="participants.csv"',
            "Cache-Control": "no-store",
          },
        });
      }

      const headers = [
        "participant_id",
        "attempt_id",
        "trial_index",
        "is_practice",
        "condition_id",
        "rep_set",
        "prior_strength",
        "favored_card",
        "prior_b",
        "signal_diagnosticity",
        "supply_mode",
        "refresh_interval_ms",
        "stake_level",
        "stake_amount",
        "cost_per_signal",
        "true_state",
        "signals_observed_count",
        "final_report",
        "stopping_time_ms",
        "chosen_card",
        "mismatch_guard_count",
        "mismatch_confirmed",
        "is_correct",
        "choice_net_payoff",
        "bayesian_final_b",
        "committed_revisions_count",
        "committed_revisions",
        "signals_observed",
        "slider_events",
        "created_at",
      ];
      const rows = data.trials.map((t) =>
        [
          t.participantId,
          t.attemptId,
          t.trialIndex,
          t.isPractice,
          t.conditionId,
          t.repSet,
          t.priorStrength,
          t.favoredCard,
          t.priorB,
          t.signalDiagnosticity,
          t.supplyMode,
          t.refreshIntervalMs ?? "",
          t.stakeLevel,
          t.stakeAmount,
          t.costPerSignal,
          t.trueState,
          t.signalsObservedCount,
          t.finalReport,
          t.stoppingTimeMs,
          t.chosenCard,
          t.mismatchGuardCount,
          t.mismatchConfirmed,
          t.isCorrect,
          t.choiceNetPayoff,
          t.bayesianFinalB,
          t.committedRevisions.length,
          t.committedRevisions,
          t.signalsObserved,
          t.sliderEvents,
          t.createdAt,
        ]
          .map(toCsvCell)
          .join(",")
      );
      const csv = [headers.join(","), ...rows].join("\n");
      return new NextResponse(csv, {
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": 'attachment; filename="trials.csv"',
          "Cache-Control": "no-store",
        },
      });
    }

    return NextResponse.json(data, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (err) {
    console.error("Error in /api/export:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Internal server error" },
      { status: 500 }
    );
  }
}

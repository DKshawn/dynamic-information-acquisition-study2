import { NextRequest, NextResponse } from "next/server";
import { listAllExportData } from "@/lib/storage";

function toCsvCell(val: unknown): string {
  const s =
    val === null || val === undefined
      ? ""
      : typeof val === "object"
      ? JSON.stringify(val)
      : String(val);
  if (s.includes(",") || s.includes('"') || s.includes("\n")) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export async function GET(req: NextRequest) {
  try {
    const adminToken = process.env.ADMIN_TOKEN;
    if (adminToken) {
      const provided =
        req.nextUrl.searchParams.get("token") ||
        req.headers.get("authorization")?.replace("Bearer ", "");
      if (provided !== adminToken) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }
    }

    const format = req.nextUrl.searchParams.get("format") || "json";
    const table = req.nextUrl.searchParams.get("table") || "trials";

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
          },
        });
      }

      const headers = [
        "participant_id",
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
        },
      });
    }

    return NextResponse.json(data);
  } catch (err) {
    console.error("Error in /api/export:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Internal server error" },
      { status: 500 }
    );
  }
}

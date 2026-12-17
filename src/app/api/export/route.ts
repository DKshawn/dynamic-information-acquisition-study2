import { NextRequest, NextResponse } from "next/server";
import { authorizeAdminRequest } from "@/lib/admin-auth";
import { downloadCsv } from "@/lib/export-csv";
import { listAllExportData, listInspectorData, listTrialEvents } from "@/lib/storage";

const headers = { "Cache-Control": "no-store" };

export async function GET(req: NextRequest) {
  try {
    const auth = authorizeAdminRequest(req);
    if (!auth.ok) {
      return NextResponse.json({ error: auth.error }, { status: auth.status, headers });
    }

    const params = req.nextUrl.searchParams;
    const table = params.get("table") || "trials";
    let limit: number | undefined;
    if (table === "trial_events" && params.has("limit")) {
      limit = Number(params.get("limit"));
      if (!Number.isInteger(limit) || limit < 1 || limit > 500) {
        return NextResponse.json({ error: "Invalid event limit" }, { status: 400, headers });
      }
    }

    if (params.get("format") === "csv") return await downloadCsv(table, limit, params.get("study_id")?.trim());
    if (table === "trial_events") {
      return NextResponse.json({ events: await listTrialEvents(limit) }, { headers });
    }
    const data = params.get("view") === "inspector" ? await listInspectorData() : await listAllExportData();
    return NextResponse.json(data, { headers });
  } catch (err) {
    console.error("Error in /api/export:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Internal server error" },
      { status: 500, headers }
    );
  }
}

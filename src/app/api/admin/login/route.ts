import { NextRequest, NextResponse } from "next/server";
import {
  ADMIN_COOKIE_NAME,
  createAdminSessionValue,
  safeTokenEquals,
} from "@/lib/admin-auth";

export async function POST(req: NextRequest) {
  try {
    const adminToken = process.env.ADMIN_TOKEN;
    if (!adminToken) {
      return NextResponse.json(
        { error: "Server ADMIN_TOKEN is not configured." },
        { status: 500 }
      );
    }

    const body = await req.json();
    const provided = String(body.token || "").trim();
    if (!provided || !safeTokenEquals(provided, adminToken)) {
      return NextResponse.json(
        { error: "Invalid admin token." },
        { status: 401 }
      );
    }

    const res = NextResponse.json(
      { ok: true },
      { headers: { "Cache-Control": "no-store" } }
    );
    res.cookies.set({
      name: ADMIN_COOKIE_NAME,
      value: createAdminSessionValue(adminToken),
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 12 * 60 * 60,
    });
    return res;
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
}

export async function DELETE() {
  const res = NextResponse.json(
    { ok: true },
    { headers: { "Cache-Control": "no-store" } }
  );
  res.cookies.set({
    name: ADMIN_COOKIE_NAME,
    value: "",
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
  return res;
}

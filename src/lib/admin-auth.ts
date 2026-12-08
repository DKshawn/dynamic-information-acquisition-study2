import crypto from "crypto";
import { NextRequest } from "next/server";

export const ADMIN_COOKIE_NAME = "dia_admin_session";
const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours

function sha256(value: string): Buffer {
  return crypto.createHash("sha256").update(value).digest();
}

export function safeTokenEquals(a: string, b: string): boolean {
  return crypto.timingSafeEqual(sha256(a), sha256(b));
}

export function createAdminSessionValue(adminToken: string): string {
  const expiresAt = Date.now() + SESSION_TTL_MS;
  const payload = `${expiresAt}`;
  const sig = crypto
    .createHmac("sha256", adminToken)
    .update(payload)
    .digest("hex");
  return `${payload}.${sig}`;
}

export function verifyAdminSessionValue(
  cookieVal: string | undefined,
  adminToken: string
): boolean {
  if (!cookieVal) return false;
  const parts = cookieVal.split(".");
  if (parts.length !== 2) return false;
  const [expiresStr, providedSig] = parts;
  const expiresAt = Number(expiresStr);
  if (!Number.isFinite(expiresAt) || expiresAt <= Date.now()) {
    return false;
  }
  const expectedSig = crypto
    .createHmac("sha256", adminToken)
    .update(expiresStr)
    .digest("hex");
  return safeTokenEquals(providedSig, expectedSig);
}

export function authorizeAdminRequest(req: NextRequest):
  | { ok: true }
  | { ok: false; status: 401 | 500; error: string } {
  const adminToken = process.env.ADMIN_TOKEN;
  // Fail closed if ADMIN_TOKEN is missing
  if (!adminToken) {
    return {
      ok: false,
      status: 500,
      error: "Server ADMIN_TOKEN is not configured.",
    };
  }

  // 1. Check HttpOnly signed session cookie
  const cookieVal = req.cookies.get(ADMIN_COOKIE_NAME)?.value;
  if (verifyAdminSessionValue(cookieVal, adminToken)) {
    return { ok: true };
  }

  // 2. Allow Authorization: Bearer <token> header for CLI/scripted researcher exports
  // Note: URL query parameter ?token=... is intentionally NOT accepted to prevent URL leakage.
  const authHeader = req.headers.get("authorization");
  if (authHeader && authHeader.startsWith("Bearer ")) {
    const bearer = authHeader.slice("Bearer ".length).trim();
    if (bearer && safeTokenEquals(bearer, adminToken)) {
      return { ok: true };
    }
  }

  return { ok: false, status: 401, error: "Unauthorized" };
}

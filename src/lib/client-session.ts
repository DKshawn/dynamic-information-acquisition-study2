import type { ClientTrial, TrialSubmissionPayload } from "@/types/experiment";

export function journalKey(id: string, t: ClientTrial) {
  return "dia:attempt:" + id + ":" + (t.isPractice ? "p" : "m") + t.trialIndex;
}
export const pendingKey = (id: string) => "dia:pending:" + id;
export type Pending = { trial: ClientTrial; body: TrialSubmissionPayload };

// Only Prolific sessions survive a tab close. Keep lab computers tab-local.
const persistentIds = new Set<string>();
export function persistParticipant(id: string) {
  persistentIds.add(id);
}

function persistent(key: string) {
  return key.startsWith("dia:prolific:") || persistentIds.has(key.split(":")[2]);
}

export function cached<T>(key: string): T | undefined {
  try {
    if (persistent(key)) {
      try {
        const raw = localStorage.getItem(key);
        if (raw) {
          const record = JSON.parse(raw);
          if (record.expires > Date.now()) return record.value;
          localStorage.removeItem(key);
        }
      } catch { /* Fall back to tab storage when cookies are blocked. */ }
    }
    const raw = sessionStorage.getItem(key);
    return raw ? JSON.parse(raw) : undefined;
  } catch {
    return undefined;
  }
}
export function remember(key: string, value?: unknown) {
  if (persistent(key)) {
    try {
      if (value === undefined) localStorage.removeItem(key);
      else localStorage.setItem(key, JSON.stringify({ value, expires: Date.now() + 86400000 }));
      sessionStorage.removeItem(key);
      return;
    } catch {
      try { localStorage.removeItem(key); } catch { /* Storage unavailable. */ }
    }
  }
  try {
    if (value === undefined) sessionStorage.removeItem(key);
    else sessionStorage.setItem(key, JSON.stringify(value));
  } catch {
    // A failed local checkpoint must never prevent the network submission.
  }
}
export function postJson(path: string, body: unknown) {
  return fetch(path, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body), signal: AbortSignal.timeout(15000),
  });
}

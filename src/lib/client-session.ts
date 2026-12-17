import type { ClientTrial, TrialSubmissionPayload } from "@/types/experiment";

export function journalKey(id: string, t: ClientTrial) {
  return "dia:attempt:" + id + ":" + (t.isPractice ? "p" : "m") + t.trialIndex;
}
export const pendingKey = (id: string) => "dia:pending:" + id;
export type Pending = { trial: ClientTrial; body: TrialSubmissionPayload };

export function cached<T>(key: string): T | undefined {
  try {
    const raw = sessionStorage.getItem(key);
    return raw ? JSON.parse(raw) : undefined;
  } catch {
    return undefined;
  }
}
export function remember(key: string, value?: unknown) {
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

import { cached, remember } from "./client-session";
import type {
  TrialEvent,
  TrialEventBatch,
  TrialEventType,
} from "@/types/experiment";

export const TRIAL_EVENT_BATCH_SIZE = 30;

export function isUuid(value: unknown): value is string {
  return (
    typeof value === "string" &&
    /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value)
  );
}

interface Log {
  attemptId: string;
  sequence: number;
  pending: TrialEvent[];
}

export function createTrialEventRecorder(
  trial: Pick<TrialEventBatch, "participantId" | "trialIndex" | "isPractice">,
  startedAt: number,
  readTrialState: (at: number) => Pick<TrialEvent, "activeTimeMs" | "signalStep">,
  key: string, checkpoint: (event: TrialEvent) => void
) {
  const endpoint = "/api/trial/events";
  const prior = cached<Log>(key + ":log");
  const attemptId = prior?.attemptId ?? crypto.randomUUID();
  const pending = prior?.pending ?? [];
  let sequence = prior?.sequence ?? 0;
  let finished = false;
  const persist = () => remember(key + ":log", finished && !pending.length ? undefined : { attemptId, sequence, pending });
  let posting = false;

  const encode = (events: TrialEvent[]) =>
    JSON.stringify({ ...trial, attemptId, events });

  const post = (body: string) =>
    fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      keepalive: true, signal: AbortSignal.timeout(12000),
      body,
    });

  async function flush(retriesLeft = 2) {
    if (posting || pending.length === 0) return;
    const batch = pending.slice(0, TRIAL_EVENT_BATCH_SIZE);
    posting = true;
    let saved = false;
    try {
      saved = (await post(encode(batch))).ok;
      if (saved) { pending.splice(0, batch.length); persist(); }
    } catch {
      // Keep the batch available for retry.
    } finally {
      posting = false;
    }
    if (saved) {
      void flush();
    } else if (retriesLeft > 0) {
      window.setTimeout(() => void flush(retriesLeft - 1), 500);
    }
  }

  function flushOnExit() {
    // Repeated batches are deduplicated by attempt and sequence on the server.
    for (let offset = 0; offset < pending.length; offset += TRIAL_EVENT_BATCH_SIZE) {
      const body = encode(pending.slice(offset, offset + TRIAL_EVENT_BATCH_SIZE));
      const queued = navigator.sendBeacon?.(
        endpoint,
        new Blob([body], { type: "application/json" })
      );
      if (!queued) void post(body).catch(() => {});
    }
  }

  function record(
    eventType: TrialEventType,
    details?: Pick<TrialEvent, "card" | "pagePersisted" | "reportB" | "signal" | "bufferThrough">,
    at = performance.now()
  ) {
    const now = eventType === "trial_start" ? startedAt : at;
    const state = readTrialState(now);
    const event: TrialEvent = {
      eventType,
      sequence: ++sequence,
      elapsedTimeMs: Math.max(state.activeTimeMs, Math.round(now - startedAt)),
      ...state,
      viewportWidth: window.innerWidth, viewportHeight: window.innerHeight,
      ...details,
    };
    finished = eventType === "trial_saved";
    pending.push(event);
    persist();
    checkpoint(event);

    if (eventType === "visibility_hidden" || eventType === "page_hide") {
      flushOnExit();
    } else {
      void flush();
    }
  }

  record(prior ? "attempt_resumed" : "trial_start");
  return { attemptId, record };
}

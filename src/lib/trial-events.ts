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

export function createTrialEventRecorder(
  trial: Pick<TrialEventBatch, "participantId" | "trialIndex" | "isPractice">,
  startedAt: number,
  readTrialState: (at: number) => Pick<TrialEvent, "activeTimeMs" | "signalStep">
) {
  const endpoint = "/api/trial/events";
  const attemptId = crypto.randomUUID();
  const pending: TrialEvent[] = [];
  let sequence = 0;
  let posting = false;

  const encode = (events: TrialEvent[]) =>
    JSON.stringify({ ...trial, attemptId, events });

  const post = (body: string) =>
    fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      keepalive: true,
      body,
    });

  async function flush(retriesLeft = 2) {
    if (posting || pending.length === 0) return;
    const batch = pending.slice(0, TRIAL_EVENT_BATCH_SIZE);
    posting = true;
    let saved = false;
    try {
      saved = (await post(encode(batch))).ok;
      if (saved) pending.splice(0, batch.length);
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
    details?: Pick<TrialEvent, "card" | "pagePersisted">,
    at = performance.now()
  ) {
    const now = eventType === "trial_start" ? startedAt : at;
    pending.push({
      eventType,
      sequence: ++sequence,
      elapsedTimeMs: Math.round(now - startedAt),
      ...readTrialState(now),
      ...details,
    });

    if (eventType === "visibility_hidden" || eventType === "page_hide") {
      flushOnExit();
    } else {
      void flush();
    }
  }

  record("trial_start");
  return { attemptId, record };
}

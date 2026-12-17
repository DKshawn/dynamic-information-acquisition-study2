import type { ParticipantRecord } from "@/types/experiment";

// Server only. A configured study map takes precedence over the single-study fallback.
export function completionLink(person: ParticipantRecord) {
  if (person.platform !== "prolific" || !person.studyId) return;
  try {
    const map = process.env.PROLIFIC_COMPLETION_URLS;
    const raw = map ? JSON.parse(map)[person.studyId] :
      process.env.PROLIFIC_COMPLETION_URL || process.env.NEXT_PUBLIC_PROLIFIC_COMPLETION_URL;
    if (!raw) return;
    const url = new URL(raw);
    if (url.origin === "https://app.prolific.com" && url.pathname === "/submissions/complete" &&
        !url.username && !url.password && /^[a-z0-9_-]+$/i.test(url.searchParams.get("cc") ?? "")) return url.href;
  } catch {
    // Never block settlement on a configuration error.
  }
}

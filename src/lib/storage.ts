import { createClient, SupabaseClient } from "@supabase/supabase-js";
import { randomUUID } from "node:crypto";
import { parseLang } from "@/lib/i18n";
import fs from "fs/promises";
import path from "path";
import {
  ParticipantRecord,
  StakeArm,
  PayoutSummary,
  RecordedTrialEvent,
  SavedTrialRecord,
  TrialEventBatch,
} from "@/types/experiment";

const LOCAL_DATA_DIR = path.join(process.cwd(), ".local-data");
const LOCAL_PARTICIPANTS_FILE = path.join(LOCAL_DATA_DIR, "participants.json");
const LOCAL_TRIALS_FILE = path.join(LOCAL_DATA_DIR, "trials.json");
const LOCAL_TRIAL_EVENTS_DIR = path.join(LOCAL_DATA_DIR, "trial-events");

export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.SUPABASE_SERVICE_ROLE_KEY
  );
}

function getSupabaseAdmin(): SupabaseClient {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error(
      "Supabase environment variables are missing. Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY."
    );
  }
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

async function ensureLocalDir() {
  if (process.env.VERCEL === "1") {
    throw new Error(
      "Local fallback storage cannot be used on Vercel. Please configure Supabase environment variables."
    );
  }
  await fs.mkdir(LOCAL_DATA_DIR, { recursive: true });
}

async function readLocalJson<T>(filePath: string, fallback: T): Promise<T> {
  try {
    const raw = await fs.readFile(filePath, "utf-8");
    return JSON.parse(raw) as T;
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code !== "ENOENT") throw e;
    return fallback;
  }
}

async function writeLocalJson<T>(filePath: string, data: T): Promise<void> {
  await ensureLocalDir();
  const tmp = filePath + "." + randomUUID() + ".tmp";
  await fs.writeFile(tmp, JSON.stringify(data), "utf-8");
  await fs.rename(tmp, filePath);
}

// In local preview several Next route bundles share one Node process.
const local = globalThis as typeof globalThis & { diaWrites?: Promise<void> };
function serialize<T>(fn: () => Promise<T>): Promise<T> {
  if (isSupabaseConfigured()) return fn();
  const run = (local.diaWrites ?? Promise.resolve()).then(fn);
  local.diaWrites = run.then(() => {}, () => {});
  return run;
}

export class DuplicateParticipantError extends Error {}

type Entry = Omit<ParticipantRecord, "stakeArm" | "beliefIncentiveArm" | "trialSchedule">;
type Cell = { stakeArm: StakeArm; beliefIncentiveArm: ParticipantRecord["beliefIncentiveArm"] };
type Schedules = Record<StakeArm, ParticipantRecord["trialSchedule"]>;

export function createParticipant(record: Entry, cells: Cell[], schedules: Schedules) {
  return serialize(() => insertParticipant(record, cells, schedules));
}

export function saveTrialRecord(record: SavedTrialRecord) {
  return serialize(() => insertTrial(record));
}

type Progress = {
  quizResponses?: ParticipantRecord["quizResponses"];
  quizPassedAt?: string | null;
  quizAttempts?: number;
  completedAt?: string;
  payoutSummary?: PayoutSummary;
};

export function updateParticipantProgress(id: string, updates: Progress) {
  return serialize(() => applyProgress(id, updates));

}

async function insertParticipant(
  record: Entry, cells: Cell[], schedules: Schedules
): Promise<ParticipantRecord> {
  if (isSupabaseConfigured()) {
    // The DB lock must cover both counting and inserting across server instances.
    const { data, error } = await getSupabaseAdmin()
      .rpc("enroll_study2", { entry: record, cells, schedules })
      .single();

    if (error?.code === "23505") throw new DuplicateParticipantError();
    if (error) throw new Error(`Supabase insert participant failed: ${error.message}`);
    return mapParticipantRow(data);
  }

  const all = await readLocalJson<ParticipantRecord[]>(LOCAL_PARTICIPANTS_FILE, []);
  if (all.some(p => p.id === record.id ||
    (p.studyVersion === record.studyVersion && (p.studyId ?? "") === (record.studyId ?? "") &&
     p.externalId.trim().toLowerCase() === record.externalId.toLowerCase()))) {
    throw new DuplicateParticipantError();
  }
  const cohort = all.filter(p => p.studyVersion === record.studyVersion &&
    (p.studyId ?? "") === (record.studyId ?? ""));
  const [selected] = cells.map(cell => ({
    cell, count: cohort.filter(p => p.stakeArm === cell.stakeArm &&
      p.beliefIncentiveArm === cell.beliefIncentiveArm).length,
  })).sort((a, b) => a.count - b.count);
  const assigned = { ...record, ...selected.cell, trialSchedule: schedules[selected.cell.stakeArm] };
  all.push(assigned);
  await writeLocalJson(LOCAL_PARTICIPANTS_FILE, all);
  return assigned;
}

export async function getParticipantById(
  id: string
): Promise<ParticipantRecord | null> {
  if (isSupabaseConfigured()) {
    const sb = getSupabaseAdmin();
    const { data, error } = await sb
      .from("participants")
      .select("*")
      .eq("id", id)
      .maybeSingle();
    if (error) throw new Error(`Supabase fetch participant failed: ${error.message}`);
    return data ? mapParticipantRow(data) : null;
  }

  const all = await readLocalJson<ParticipantRecord[]>(LOCAL_PARTICIPANTS_FILE, []);
  return all.find((p) => p.id === id) ?? null;
}

async function applyProgress(id: string, updates: Progress): Promise<boolean> {
  if (isSupabaseConfigured()) {
    const sb = getSupabaseAdmin();
    const payload: Record<string, unknown> = {};
    if (updates.quizAttempts !== undefined) payload.quiz_attempts = updates.quizAttempts;
    const quiz = updates.quizResponses;
    if (quiz) {
      payload.quiz_responses = quiz;
      payload.quiz_revision = quiz.length;
      payload.quiz_passed_at = updates.quizPassedAt;
    }
    if (updates.completedAt !== undefined) payload.completed_at = updates.completedAt;
    if (updates.payoutSummary !== undefined) {
      payload.payout_summary = updates.payoutSummary;
      payload.choice_bonus_trial_index = updates.payoutSummary.choiceTrialIndex;
      payload.belief_bonus_trial_index = updates.payoutSummary.beliefTrialIndex;
      payload.base_pay = updates.payoutSummary.basePay;
      payload.choice_bonus = updates.payoutSummary.choiceBonus;
      payload.belief_bonus = updates.payoutSummary.beliefBonus;
      payload.total_pay = updates.payoutSummary.totalPay;
    }

    // One atomic compare-and-set, even across different serverless instances.
    let query = sb.from("participants").update(payload).eq("id", id).is("completed_at", null);
    if (quiz) query = query.eq("quiz_revision", quiz.length - 1).is("quiz_passed_at", null);
    if (updates.payoutSummary) query = query.is("payout_summary", null);
    const { data, error } = await query.select("id");
    if (error) throw new Error(`Supabase update participant failed: ${error.message}`);
    return data.length === 1;
  }

  const all = await readLocalJson<ParticipantRecord[]>(LOCAL_PARTICIPANTS_FILE, []);
  const idx = all.findIndex((p) => p.id === id);
  const p = all[idx];
  if (!p || p.completedAt || p.payoutSummary) return false;
  if (updates.quizResponses && (p.quizPassedAt ||
    (p.quizResponses?.length ?? 0) !== updates.quizResponses.length - 1)) return false;
  all[idx] = { ...p, ...updates };
  await writeLocalJson(LOCAL_PARTICIPANTS_FILE, all);
  return true;
}

export class DuplicateTrialError extends Error {
  constructor(message = "Trial has already been submitted.") {
    super(message);
    this.name = "DuplicateTrialError";
  }
}

export async function getTrialForParticipant(
  participantId: string,
  isPractice: boolean,
  trialIndex: number
): Promise<SavedTrialRecord | null> {
  if (isSupabaseConfigured()) {
    const sb = getSupabaseAdmin();
    const { data, error } = await sb
      .from("trials")
      .select("*")
      .eq("participant_id", participantId)
      .eq("is_practice", isPractice)
      .eq("trial_index", trialIndex)
      .maybeSingle();
    if (error) throw new Error(`Supabase fetch trial failed: ${error.message}`);
    return data ? mapTrialRow(data) : null;
  }

  const all = await readLocalJson<SavedTrialRecord[]>(LOCAL_TRIALS_FILE, []);
  return (
    all.find(
      (t) =>
        t.participantId === participantId &&
        t.isPractice === isPractice &&
        t.trialIndex === trialIndex
    ) ?? null
  );
}

async function insertTrial(record: SavedTrialRecord): Promise<void> {
  if (isSupabaseConfigured()) {
    const sb = getSupabaseAdmin();
    const { error } = await sb.from("trials").insert({
      participant_id: record.participantId,
      attempt_id: record.attemptId ?? null,
      trial_index: record.trialIndex,
      is_practice: record.isPractice,
      condition_id: record.conditionId,
      rep_set: record.repSet,
      prior_strength: record.priorStrength,
      favored_card: record.favoredCard,
      prior_b: record.priorB,
      signal_diagnosticity: record.signalDiagnosticity,
      supply_mode: record.supplyMode,
      refresh_interval_ms: record.refreshIntervalMs,
      stake_level: record.stakeLevel,
      stake_amount: record.stakeAmount,
      stake_arm: record.stakeArm,
      discount_factor: record.discountFactor,
      cost_per_signal: record.costPerSignal,
      true_state: record.trueState,
      signals_generated: record.signalsGenerated,
      signals_observed_count: record.signalsObservedCount,
      signals_observed: record.signalsObserved,
      slider_events: record.sliderEvents,
      committed_revisions: record.committedRevisions,
      final_report: record.finalReport,
      stopping_time_ms: record.stoppingTimeMs,
      chosen_card: record.chosenCard,
      mismatch_guard_count: record.mismatchGuardCount,
      mismatch_confirmed: record.mismatchConfirmed,
      is_correct: record.isCorrect,
      choice_net_payoff: record.choiceNetPayoff,
      bayesian_final_b: record.bayesianFinalB,
    });
    if (error) {
      if (error.code === "23505") {
        throw new DuplicateTrialError();
      }
      throw new Error(`Supabase insert trial failed: ${error.message}`);
    }
    return;
  }

  const all = await readLocalJson<SavedTrialRecord[]>(LOCAL_TRIALS_FILE, []);
  const exists = all.some(
    (t) =>
      t.participantId === record.participantId &&
      t.isPractice === record.isPractice &&
      t.trialIndex === record.trialIndex
  );
  if (exists) {
    throw new DuplicateTrialError();
  }
  all.push(record);
  await writeLocalJson(LOCAL_TRIALS_FILE, all);
}

export async function getTrialsForParticipant(
  participantId: string
): Promise<SavedTrialRecord[]> {
  if (isSupabaseConfigured()) {
    const sb = getSupabaseAdmin();
    const { data, error } = await sb
      .from("trials")
      .select("*")
      .eq("participant_id", participantId)
      .order("is_practice", { ascending: false })
      .order("trial_index", { ascending: true });
    if (error) throw new Error(`Supabase fetch trials failed: ${error.message}`);
    return (data ?? []).map(mapTrialRow);
  }

  const all = await readLocalJson<SavedTrialRecord[]>(LOCAL_TRIALS_FILE, []);
  return all
    .filter((t) => t.participantId === participantId)
    .sort((a, b) => Number(b.isPractice) - Number(a.isPractice) || a.trialIndex - b.trialIndex);
}

export async function saveTrialEvents({ events, ...attempt }: TrialEventBatch): Promise<void> {
  if (isSupabaseConfigured()) {
    const { error } = await getSupabaseAdmin().from("trial_events").upsert(
      events.map((event) => ({
        participant_id: attempt.participantId,
        trial_index: attempt.trialIndex,
        is_practice: attempt.isPractice,
        attempt_id: attempt.attemptId,
        sequence: event.sequence,
        event_type: event.eventType,
        elapsed_time_ms: event.elapsedTimeMs,
        active_time_ms: event.activeTimeMs,
        signal_step: event.signalStep,
        card: event.card ?? null,
        page_persisted: event.pagePersisted ?? null,
        viewport_width: event.viewportWidth,
        viewport_height: event.viewportHeight,
        signal: event.signal,
        report_b: event.reportB,
        buffer_through: event.bufferThrough,
      })),
      {
        onConflict: "participant_id,is_practice,trial_index,attempt_id,sequence",
        ignoreDuplicates: true,
      }
    );
    if (error) throw new Error(`Supabase save trial events failed: ${error.message}`);
    return;
  }

  await ensureLocalDir();
  await fs.mkdir(LOCAL_TRIAL_EVENTS_DIR, { recursive: true });
  const receivedAt = new Date().toISOString();
  const block = attempt.isPractice ? "p" : "m";
  const prefix = `${attempt.participantId}-${block}${attempt.trialIndex}-${attempt.attemptId}`;
  await Promise.all(events.map(async (event) => {
    const file = path.join(LOCAL_TRIAL_EVENTS_DIR, `${prefix}-${event.sequence}.json`);
    const temporary = path.join(LOCAL_TRIAL_EVENTS_DIR, `${randomUUID()}.tmp`);
    const record: RecordedTrialEvent = { ...attempt, ...event, receivedAt };
    try {
      await fs.writeFile(temporary, JSON.stringify(record), { flag: "wx" });
      // Publish a complete event without overwriting an earlier copy on retry.
      await fs.link(temporary, file);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
    } finally {
      await fs.rm(temporary, { force: true });
    }
  }));
}

// Cursor pagination keeps large exports independent of the REST row limit.
// A short page may be a server cap. Only an empty page marks the end.
const participantSummaryColumns = "id,external_id,platform,language,belief_incentive_arm,stake_arm,quiz_attempts,created_at,completed_at,payout_summary";

async function* databaseRows(
  table: "participants" | "trials" | "trial_events",
  limit?: number,
  projection: "all" | "summary" = "all",
) {
  const sb = getSupabaseAdmin();
  const newestFirst = table === "trial_events";
  let cursor: string | number | undefined;
  let remaining = limit ?? Infinity;
  while (remaining > 0) {
    const source = sb.from(table);
    const select = projection === "summary" ? source.select(participantSummaryColumns) : source.select("*");
    let query = select.order("id", { ascending: !newestFirst })
      .limit(Math.min(remaining, table === "trial_events" ? 500 : 150));
    if (cursor !== undefined) {
      query = newestFirst ? query.lt("id", cursor) : query.gt("id", cursor);
    }
    const { data, error } = await query;
    if (error) throw new Error(`Supabase export of ${table} failed: ${error.message}`);
    if (!data?.length) return;
    const next = data[data.length - 1].id;
    if (next == null || next === cursor) throw new Error(`Invalid ${table} export cursor`);
    cursor = next;
    remaining -= data.length;
    yield* data;
  }
}

export async function* exportTrialEvents(limit?: number): AsyncGenerator<RecordedTrialEvent> {
  if (isSupabaseConfigured()) {
    for await (const row of databaseRows("trial_events", limit)) {
      yield {
        id: row.id,
        participantId: row.participant_id,
        trialIndex: row.trial_index,
        isPractice: row.is_practice,
        attemptId: row.attempt_id,
        sequence: row.sequence,
        eventType: row.event_type,
        elapsedTimeMs: row.elapsed_time_ms,
        activeTimeMs: row.active_time_ms,
        signalStep: row.signal_step,
        card: row.card ?? undefined,
        pagePersisted: row.page_persisted ?? undefined,
        viewportWidth: row.viewport_width,
        viewportHeight: row.viewport_height,
        signal: row.signal,
        reportB: row.report_b == null ? undefined : Number(row.report_b),
        bufferThrough: row.buffer_through,
        receivedAt: row.received_at,
      };
    }
    return;
  }

  yield* await localTrialEvents(limit);
}

async function localTrialEvents(limit?: number): Promise<RecordedTrialEvent[]> {
  let files: string[];
  try {
    files = await fs.readdir(LOCAL_TRIAL_EVENTS_DIR);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw error;
  }
  // Bound concurrent reads even when many local sessions have accumulated.
  const eventFiles = files.filter((file) => file.endsWith(".json"));
  const events: RecordedTrialEvent[] = [];
  for (let index = 0; index < eventFiles.length; index += 100) {
    const page = await Promise.all(eventFiles.slice(index, index + 100).map(async (file) => {
      const json = await fs.readFile(path.join(LOCAL_TRIAL_EVENTS_DIR, file), "utf-8");
      return JSON.parse(json) as RecordedTrialEvent;
    }));
    events.push(...page);
  }
  return events
    .sort((a, b) => b.receivedAt.localeCompare(a.receivedAt) || b.sequence - a.sequence)
    .slice(0, limit ?? events.length);
}

// Supabase stores these columns separately from the nested settlement.
export type ExportParticipant = ParticipantRecord & {
  choiceBonusTrialIndex?: number | null;
  beliefBonusTrialIndex?: number | null;
  basePay?: number;
  choiceBonus?: number | null;
  beliefBonus?: number | null;
  totalPay?: number | null;
};

type ParticipantSummary = Pick<ParticipantRecord,
  "id" | "externalId" | "platform" | "language" | "beliefIncentiveArm" | "stakeArm" |
  "quizAttempts" | "createdAt" | "completedAt" | "payoutSummary"
>;

export async function* participantSummaries(): AsyncGenerator<ParticipantSummary> {
  if (!isSupabaseConfigured()) {
    yield* await readLocalJson<ParticipantRecord[]>(LOCAL_PARTICIPANTS_FILE, []);
    return;
  }
  for await (const row of databaseRows("participants", undefined, "summary")) {
    yield mapParticipantSummary(row);
  }
}

export async function* exportParticipants(): AsyncGenerator<ExportParticipant> {
  if (!isSupabaseConfigured()) {
    yield* await readLocalJson<ParticipantRecord[]>(LOCAL_PARTICIPANTS_FILE, []);
    return;
  }
  for await (const row of databaseRows("participants")) {
    yield {
      ...mapParticipantRow(row),
      choiceBonusTrialIndex: row.choice_bonus_trial_index,
      beliefBonusTrialIndex: row.belief_bonus_trial_index,
      basePay: row.payout_summary?.basePay ?? row.client_context?.basePay ?? row.base_pay,
      choiceBonus: row.choice_bonus,
      beliefBonus: row.belief_bonus,
      totalPay: row.total_pay,
    };
  }
}

export async function* exportTrials(): AsyncGenerator<SavedTrialRecord> {
  if (!isSupabaseConfigured()) {
    yield* await readLocalJson<SavedTrialRecord[]>(LOCAL_TRIALS_FILE, []);
    return;
  }
  for await (const row of databaseRows("trials")) yield mapTrialRow(row);
}

async function collect<T>(source: AsyncIterable<T>) {
  const records: T[] = [];
  for await (const record of source) records.push(record);
  return records;
}

export function listTrialEvents(limit?: number) {
  return collect(exportTrialEvents(limit));
}

export async function listAllExportData() {
  const [participants, trials] = await Promise.all([
    collect(exportParticipants()), collect(exportTrials()),
  ]);
  return {
    storageMode: isSupabaseConfigured() ? "supabase" : "local_preview",
    participants: participants.sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    trials: trials.sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
  };
}

// Keep the inspector small even when the full CSVs contain many MB of traces.
export async function listInspectorData() {
  const participants = [];
  for await (const p of participantSummaries()) {
    participants.push({
      id: p.id, externalId: p.externalId, platform: p.platform, language: p.language,
      beliefIncentiveArm: p.beliefIncentiveArm, stakeArm: p.stakeArm, quizAttempts: p.quizAttempts,
      createdAt: p.createdAt, completedAt: p.completedAt, totalPay: p.payoutSummary?.totalPay,
    });
  }
  let recent: SavedTrialRecord[];
  let trialCount: number;
  if (isSupabaseConfigured()) {
    const { data, error, count } = await getSupabaseAdmin().from("trials")
      .select("*", { count: "exact" })
      .order("created_at", { ascending: false }).order("id", { ascending: false }).limit(30);
    if (error) throw new Error(error.message);
    recent = (data ?? []).map(mapTrialRow);
    trialCount = count ?? recent.length;
  } else {
    const trials = await collect(exportTrials());
    trialCount = trials.length;
    recent = trials.sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 30);
  }
  return {
    storageMode: isSupabaseConfigured() ? "supabase" : "local_preview",
    participants: participants.sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    trialCount,
    trials: recent.map((t) => ({
      participantId: t.participantId, isPractice: t.isPractice, trialIndex: t.trialIndex,
      conditionId: t.conditionId, repSet: t.repSet, supplyMode: t.supplyMode,
      priorB: t.priorB, stakeAmount: t.stakeAmount, signalsObservedCount: t.signalsObservedCount,
      revisionCount: t.committedRevisions.length, finalReport: t.finalReport,
      chosenCard: t.chosenCard, trueState: t.trueState, isCorrect: t.isCorrect,
      stoppingTimeMs: t.stoppingTimeMs,
    })),
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapParticipantSummary(row: any): ParticipantSummary {
  return {
    id: row.id,
    externalId: row.external_id,
    platform: row.platform,
    language: parseLang(row.language),
    beliefIncentiveArm: row.belief_incentive_arm,
    stakeArm: row.stake_arm ?? null,
    quizAttempts: row.quiz_attempts,
    completedAt: row.completed_at,
    payoutSummary: row.payout_summary,
    createdAt: row.created_at,
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapParticipantRow(row: any): ParticipantRecord {
  return {
    ...mapParticipantSummary(row),
    studyId: row.study_id,
    sessionId: row.session_id,
    prngSeed: row.prng_seed,
    trialSchedule: row.trial_schedule,
    consentAcceptedAt: row.consent_accepted_at,
    studyVersion: row.study_version,
    clientContext: row.client_context,
    quizResponses: row.quiz_responses,
    quizPassedAt: row.quiz_passed_at,
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapTrialRow(row: any): SavedTrialRecord {
  return {
    id: row.id,
    participantId: row.participant_id,
    attemptId: row.attempt_id ?? null,
    trialIndex: row.trial_index,
    isPractice: row.is_practice,
    conditionId: row.condition_id,
    repSet: row.rep_set,
    priorStrength: Number(row.prior_strength),
    favoredCard: row.favored_card,
    priorB: Number(row.prior_b),
    signalDiagnosticity: Number(row.signal_diagnosticity),
    supplyMode: row.supply_mode,
    refreshIntervalMs: row.refresh_interval_ms,
    stakeLevel: row.stake_level,
    stakeAmount: Number(row.stake_amount),
    stakeArm: row.stake_arm ?? null,
    discountFactor: row.discount_factor == null ? null : Number(row.discount_factor),
    costPerSignal: row.cost_per_signal == null ? null : Number(row.cost_per_signal),
    trueState: row.true_state,
    signalsGenerated: row.signals_generated,
    signalsObservedCount: row.signals_observed_count,
    signalsObserved: row.signals_observed,
    sliderEvents: row.slider_events,
    committedRevisions: row.committed_revisions,
    finalReport: Number(row.final_report),
    stoppingTimeMs: row.stopping_time_ms,
    chosenCard: row.chosen_card,
    mismatchGuardCount: Number(row.mismatch_guard_count ?? 0),
    mismatchConfirmed: Boolean(row.mismatch_confirmed ?? false),
    isCorrect: row.is_correct,
    choiceNetPayoff: Number(row.choice_net_payoff),
    bayesianFinalB: Number(row.bayesian_final_b),
    createdAt: row.created_at,
  };
}

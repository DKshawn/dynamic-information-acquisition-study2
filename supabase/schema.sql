-- Study 2: Dynamic Belief Revision Experiment Schema for Supabase (PostgreSQL)
-- Run this SQL in your Supabase SQL Editor before deploying to production.

create extension if not exists pgcrypto;

create table if not exists public.participants (
  id uuid primary key default gen_random_uuid(),
  external_id text not null,
  platform text not null default 'direct', -- 'prolific' | 'lab' | 'direct'
  language text not null default 'en' check (language in ('en', 'ja')),
  study_id text,
  session_id text,
  belief_incentive_arm text not null check (belief_incentive_arm in ('incentivized', 'no_incentive')),
  prng_seed text not null,
  trial_schedule jsonb not null, -- Full pre-generated schedule including server-only true_state
  quiz_attempts integer not null default 0,
  consent_accepted_at timestamptz,
  completed_at timestamptz,
  choice_bonus_trial_index integer,
  belief_bonus_trial_index integer,
  base_pay numeric(10, 2) not null default 2.00,
  choice_bonus numeric(10, 2),
  belief_bonus numeric(10, 2),
  total_pay numeric(10, 2),
  payout_summary jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_participants_external_id on public.participants (external_id);
create index if not exists idx_participants_created_at on public.participants (created_at desc);

create table if not exists public.trials (
  id uuid primary key default gen_random_uuid(),
  participant_id uuid not null references public.participants(id) on delete cascade,
  trial_index integer not null, -- 1-based position in participant's randomized sequence
  is_practice boolean not null default false,
  condition_id text not null,
  rep_set integer not null, -- 1 or 2 (condition-matched sets)
  prior_strength numeric(4, 2) not null, -- 0.50 or 0.80
  favored_card text not null check (favored_card in ('A', 'B', 'none')),
  prior_b numeric(4, 2) not null, -- 0.20, 0.50, or 0.80
  signal_diagnosticity numeric(4, 2) not null default 0.70,
  supply_mode text not null check (supply_mode in ('fast', 'slow', 'self_paced')),
  refresh_interval_ms integer, -- 1000, 4000, or null for self_paced
  stake_level text not null check (stake_level in ('low', 'high')),
  stake_amount numeric(10, 2) not null,
  cost_per_signal numeric(10, 4) not null,
  true_state text not null check (true_state in ('A', 'B')),
  signals_generated jsonb not null, -- Full 20-signal sequence generated for this trial
  signals_observed_count integer not null,
  signals_observed jsonb not null, -- Array of { step, signal, arrived_at_ms }
  slider_events jsonb not null, -- Array of { t_ms, event_type, value, signal_step }
  committed_revisions jsonb not null, -- Array of committed slider points { t_ms, value, signal_step }
  final_report numeric(5, 4) not null,
  stopping_time_ms integer not null,
  chosen_card text not null check (chosen_card in ('A', 'B')),
  mismatch_guard_count integer not null default 0,
  mismatch_confirmed boolean not null default false,
  is_correct boolean not null,
  choice_net_payoff numeric(10, 2) not null,
  bayesian_final_b numeric(6, 5) not null,
  created_at timestamptz not null default now(),
  unique (participant_id, is_practice, trial_index)
);

-- Existing deployments can run this schema again to add event tracking.
alter table public.trials add column if not exists attempt_id uuid;

-- Lifecycle events are saved even when the trial itself is never submitted.
create table if not exists public.trial_events (
  id bigint generated always as identity primary key,
  participant_id uuid not null references public.participants(id) on delete cascade,
  is_practice boolean not null,
  trial_index integer not null check (trial_index > 0),
  attempt_id uuid not null,
  sequence integer not null check (sequence > 0),
  event_type text not null check (event_type in (
    'trial_start', 'choice_click', 'pause_start', 'pause_end',
    'guard_confirm', 'guard_return', 'visibility_hidden', 'visibility_visible',
    'window_blur', 'window_focus', 'page_hide', 'save_failed', 'trial_saved'
  )),
  elapsed_time_ms integer not null check (elapsed_time_ms >= 0),
  active_time_ms integer not null check (active_time_ms between 0 and elapsed_time_ms),
  signal_step integer not null check (signal_step >= 0),
  card text check (card in ('A', 'B')),
  page_persisted boolean,
  received_at timestamptz not null default now(),
  unique (participant_id, is_practice, trial_index, attempt_id, sequence)
);

create index if not exists idx_trials_participant_id on public.trials (participant_id);
create index if not exists idx_trials_condition_id on public.trials (condition_id);

-- Lock down direct public/anon API access; Next.js server routes use service_role key
alter table public.participants enable row level security;
alter table public.trials enable row level security;
alter table public.trial_events enable row level security;
revoke all on table public.participants, public.trials, public.trial_events from anon, authenticated, public;
grant select, insert on table public.trial_events to service_role;

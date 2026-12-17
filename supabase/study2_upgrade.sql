-- Compatible with existing linear and multiplicative sessions. No backfill.
begin;
alter table public.participants add column if not exists stake_arm text check (stake_arm in ('lower', 'higher'));
alter table public.trials add column if not exists stake_arm text check (stake_arm in ('lower', 'higher'));
alter table public.trials add column if not exists discount_factor numeric(7, 6) check (discount_factor > 0 and discount_factor < 1);
alter table public.trials alter column cost_per_signal drop not null;

-- Existing deployments can run this schema again to add event tracking.
alter table public.trials add column if not exists attempt_id uuid;

-- Existing deployments can run this schema again to allow Simplified Chinese ('zh').
alter table public.participants drop constraint if exists participants_language_check;
alter table public.participants add constraint participants_language_check check (language in ('en', 'ja', 'zh'));

alter table public.participants
  add column if not exists study_version text,
  add column if not exists client_context jsonb,
  add column if not exists quiz_responses jsonb,
  add column if not exists quiz_revision integer not null default 0,
  add column if not exists quiz_passed_at timestamptz;
create unique index if not exists participants_study2_identity
  on public.participants (coalesce(study_id, ''), lower(btrim(external_id)))
  where study_version = 'study2-v2';

alter table public.trial_events
  add column if not exists viewport_width integer,
  add column if not exists viewport_height integer,
  add column if not exists signal text check (signal in ('A','B')),
  add column if not exists report_b numeric(5,4) check (report_b between 0 and 1),
  add column if not exists buffer_through integer;
alter table public.trial_events drop constraint if exists trial_events_event_type_check;
alter table public.trial_events add constraint trial_events_event_type_check
  check (event_type in (
    'trial_start','choice_click','pause_start','pause_end','guard_confirm','guard_return',
    'visibility_hidden','visibility_visible','window_blur','window_focus','page_hide',
    'save_failed','trial_saved','signal_shown','report_click','viewport_change',
    'attempt_resumed','buffer_ready','buffer_wait','buffer_end'
  ));
notify pgrst, 'reload schema';
commit;

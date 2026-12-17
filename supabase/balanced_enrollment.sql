-- Apply after schema.sql or study2_upgrade.sql and before deploying the new start route.
-- Existing sessions keep their original assignments and schedules.
begin;
alter table public.participants alter column base_pay set default 3.00;
create index if not exists participants_assignment_counts
  on public.participants (study_version, coalesce(study_id, ''), stake_arm, belief_incentive_arm);

create or replace function public.enroll_study2(entry jsonb, cells jsonb, schedules jsonb)
returns setof public.participants
language plpgsql volatile security invoker
set search_path = pg_catalog
as $$
declare
  cohort text := coalesce(entry->>'studyId', '');
  version_id text := entry->>'studyVersion';
  menu text;
  incentive text;
begin
  -- Separate statement so the count sees the preceding transaction's commit
  -- under PostgREST's default READ COMMITTED isolation.
  perform pg_advisory_xact_lock(hashtext(version_id), hashtext(cohort));

  select candidate->>'stakeArm', candidate->>'beliefIncentiveArm'
    into strict menu, incentive
  from jsonb_array_elements(cells) with ordinality as c(candidate, priority)
  left join public.participants p
    on p.study_version = version_id and coalesce(p.study_id, '') = cohort
    and p.stake_arm = candidate->>'stakeArm'
    and p.belief_incentive_arm = candidate->>'beliefIncentiveArm'
  group by candidate, priority
  order by count(p.id), priority
  limit 1;

  return query
  insert into public.participants (
    id, external_id, platform, language, study_id, session_id, study_version,
    stake_arm, belief_incentive_arm, prng_seed, trial_schedule, client_context,
    quiz_responses, consent_accepted_at, base_pay
  ) values (
    (entry->>'id')::uuid, entry->>'externalId', entry->>'platform', entry->>'language',
    entry->>'studyId', entry->>'sessionId', version_id, menu, incentive,
    entry->>'prngSeed', schedules->menu, entry->'clientContext',
    '[]'::jsonb, (entry->>'consentAcceptedAt')::timestamptz, coalesce((entry->>'basePay')::numeric, 3.00)
  ) returning *;
end;
$$;
revoke all on function public.enroll_study2(jsonb,jsonb,jsonb) from public, anon, authenticated;
grant execute on function public.enroll_study2(jsonb,jsonb,jsonb) to service_role;
notify pgrst, 'reload schema';
commit;

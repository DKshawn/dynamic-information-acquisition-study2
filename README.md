# Study 2: Dynamic Belief Revision (Web Experiment)

Next.js (TypeScript) + Supabase web implementation of the simplified two-state, two-action sequential learning & belief-revision experiment.

## Design Highlights
- **Two-state, two-action environment**: Hidden winning card $\omega \in \{A, B\}$, prior $\pi_0 \in \{0.50, 0.80\}$ (favored card randomized), binary signal accuracy $q = 0.70$, max 20 signals per trial.
- **High Value of Information (VOI)**: Linear signal fee of 2.0% of stake per signal (`$0.04` / `¥6` at Low Stake `$2.00` / `¥300`; `$0.12` / `¥18` at High Stake `$6.00` / `¥900`) paired with a `$2.40` / `¥360` trial budget so optimal Bayesian stopping gathers ~6.31 signals at `0.50` prior (VOI `+29.7%`) and ~3.04 signals at `0.80` prior (VOI `+4.5%`).
- **Within-subject factorial design (24 main trials + 3 practice)**:
  - Prior strength: `0.50`, `0.80`
  - Supply mode: `fast` (`1.0s`), `slow` (`4.0s`), `self_paced`
  - Stake level: `low` (`$2.00` / `¥300`), `high` (`$6.00` / `¥900`)
  - 2 condition-matched repetitions (`rep_set` 1 & 2), fully randomized order per participant.
- **Between-subject cross-randomization**: `incentivized` (decoupled BSR belief bonus on a separate random trial & random instant $t^*$) vs `no_incentive` (flat completion bonus).
- **UI & Logging**: Permanent prior & diagnosticity bar, mouse-only probability slider initialized at the trial's prior (no 0/100 auto-submit), independent `Stop & Choose Card A / B` buttons, millisecond `performance.now()` timestamps.

## Local Development (Preview Mode)
No Supabase credentials are required to test locally; sessions automatically write to `.local-data/` when `NEXT_PUBLIC_SUPABASE_URL` is unset.

```bash
npm install
npm run dev
```
- Study entry: `http://localhost:3000`
- Open `http://localhost:3000/admin` with `ADMIN_TOKEN` to inspect data and download CSV files.
- Test specific arm locally: `http://localhost:3000/?arm=incentivized` or `?arm=no_incentive`

## Connecting Supabase (Before Vercel Deployment)
1. Create a Supabase project and run `supabase/schema.sql` in the SQL Editor. Run the updated schema on an existing project before deploying the trial event logger.
2. Copy `.env.example` to `.env.local` and fill:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `ADMIN_TOKEN` (recommended before deploying publicly)
3. When ready to connect Prolific, set `NEXT_PUBLIC_PROLIFIC_COMPLETION_URL` and pass `?PROLIFIC_PID={{%PROLIFIC_PID%}}&STUDY_ID={{%STUDY_ID%}}&SESSION_ID={{%SESSION_ID%}}` in Prolific's study URL.

## Analysis exports

Sign in at `/admin` and open **CSV downloads**. Each link requests
`/api/export?format=csv&table=<name>` using the admin session. The recent trials
and events previews show 30 rows each. CSV downloads page through the full tables.
For reproducible joins, download the set after submissions have finished. The
files are separate requests and can reflect different times during a live study.

| File | Row unit | Key fields and uses |
| --- | --- | --- |
| `participants.csv` | One session, including incomplete sessions | Assignment, consent, quiz attempts, both bonus draws, payment, random seed, full schedule and payout JSON |
| `trials.csv` | One saved practice or main round | Conditions, generated and observed signals, raw slider traces, revisions, stopping time, choice, payoff, Bayesian benchmark, incentive arm and selected bonus flags |
| `trial_events.csv` | One lifecycle event | Include attempts without a saved trial. Order each attempt by `sequence`. |
| `trial_schedule.csv` | One assigned round | Left join to saved trials to find unsubmitted rounds. Generated signals include unseen draws. |
| `signals.csv` | One displayed signal | `step`, `signal`, `arrived_at_ms` and posterior `bayesian_b`. Rounds with zero signals stay in `trials.csv`. |
| `slider_events.csv` | One raw slider event | Drag starts, moves and releases, including unchanged releases |
| `committed_revisions.csv` | One change to the effective forecast | Previous and new values, signed change and posterior at the recorded signal step |

Join `participants.id` to `participant_id`. Match planned and saved rounds on
`participant_id, is_practice, trial_index`. Include `attempt_id` when linking events
to a submission. Practice and main rounds both start at 1. Use the within-file
`sequence` to break timestamp ties. Use `signal_step` for the evidence available at
each slider action. The local preview can have blank database-generated IDs.

### Reproducing rewards

- Use `choice_trial_index` and `belief_trial_index` with **main rounds only**.
  The database columns `choice_bonus_trial_index` and `belief_bonus_trial_index`
  are also exported. The `choice_trial_*` fields describe the selected card choice.
- On the selected belief round, start with `prior_b` and apply committed revisions in
  sequence through `t_ms <= belief_eval_time_ms`. The result is
  `belief_report_at_eval` (probability of B). For `y = 1` if `belief_trial_true_state`
  is B and 0 otherwise, `bsr_score` is `1 - (belief_report_at_eval - y)^2` rounded
  to four decimals. The draw ranges from 0.0000 to 0.9999 in steps of 0.0001.
  `bsr_won` is true only when `bsr_random_draw < bsr_score`. Ties lose, including
  a draw and score of zero. Use the stored `belief_bonus` for the amount paid.
- Fixed-bonus sessions and unsettled sessions have blank BSR fields. On
  `trials.csv` the two bonus amounts appear only on their selected main rounds.
  A fixed forecast bonus belongs to the session. Check `completed_at` before
  treating any configured base pay as settled. All monetary fields are in USD.

`net_signals_b` counts B minus A. `relative_signal_cost` divides the fee by the
stake (0.02 for both current stake levels). `choice_report_mismatch` is blank at
a 50/50 report. Use `is_practice` to exclude practice data. Archive the raw
CSVs privately because they include external identifiers and hidden outcomes.
Use a CSV parser for fields containing JSON and load IDs as strings.

Run `npm run build` followed by `python3 tests/test_csv_export.py -v` to test the
protected download routes against synthetic records and a paginated local REST fixture.

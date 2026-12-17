# Study 2: Dynamic Belief Revision (Web Experiment)

Next.js (TypeScript) + Supabase web implementation of the simplified two-state, two-action sequential learning & belief-revision experiment.

## Design Highlights
- **Two possible winners**: Prior strength is 50% or 80%, with the favored card randomized. Each signal independently matches the winner with probability 70%. There is no signal-count limit. Participants may choose before seeing a signal.
- **Choice bonus**: Select one main round at random. An incorrect choice earns zero. A correct choice earns `W * 0.978 ** n` dollars for `n` displayed signals. Each signal reduces the remaining prize by 2.2%. Time and slider moves alone leave it unchanged. Compute from the starting prize and round once to cents. A very long trial can round to zero and still continue. The fixed participation fee and forecast award are separate.
- **Independent participant assignments**: Randomize the prize menu (`lower`: $3/$6, `higher`: $6/$12) and forecast incentive separately, each 50/50. All four combinations have equal probability. The $6 prize is high within the lower menu and low within the higher menu.
- **Within-subject factorial design (24 main trials + 3 practice)**:
  - Prior strength: `0.50`, `0.80`
  - Supply mode: `fast` (`1.0s`), `slow` (`4.0s`), `self_paced`
  - Stake level: `low` or `high` within the assigned menu
  - 2 condition-matched repetitions (`rep_set` 1 & 2), fully randomized order per participant.
- **Forecast treatment**: `incentivized` (decoupled BSR belief bonus on a separate random trial & random instant $t^*$) vs `no_incentive` (flat completion bonus).
- **UI & Logging**: Starting probabilities, one history of numbered signals and the signal accuracy, mouse-only probability slider initialized at the trial's prior (no 0/100 auto-submit), independent `Stop & Choose Card A / B` buttons, millisecond `performance.now()` timestamps.

### Signal stream

The trial schedule includes a first buffer. The browser refills it from `/api/trial/signals` before depletion. Requesting a buffer does not display or charge for signals. For a new round, signal `step` (one-based) is determined by HMAC-SHA256 with the session seed as UTF-8 key and the UTF-8 message `signal-v1:{practice|main}:{trial_index}:{step}`. The first four bytes read as a big-endian unsigned integer divided by 2^32 are compared to the signal accuracy. A lower value produces the winner. Both refills and submissions use that sequence. The seed and hidden winner remain server-side during play.

The board follows new signals within a fixed-height history. Scrolling up pauses automatic scrolling only. Use the latest-signal button or scroll to the bottom to resume following. Automatic arrivals and prize reductions continue during review.

## Local Development (Preview Mode)
No Supabase credentials are required to test locally; sessions automatically write to `.local-data/` when `NEXT_PUBLIC_SUPABASE_URL` is unset.

```bash
npm install
npm run dev
```
- Study entry: `http://localhost:3000`
- Open `http://localhost:3000/admin` with `ADMIN_TOKEN` to inspect data and download CSV files.
- Test specific arm locally: `http://localhost:3000/?arm=incentivized` or `?arm=no_incentive`
- In development only, use `?stakes=lower` or `?stakes=higher` to fix a menu. Production ignores both treatment overrides.
- In development, `?preview=guide&stakes=higher&lang=ja` starts at the instructions. Pass the quiz to try all 3 practice and 24 main rounds in memory. The preview creates no participant, saves no data and ends without a payout.

## Connecting Supabase (Before Vercel Deployment)
1. Run `supabase/schema.sql` in the SQL Editor before updating an existing deployment or starting a new one. It adds nullable stake assignments and a discount factor and makes the legacy signal fee optional. Existing records keep their original terms.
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
| `trial_schedule.csv` | One assigned round | Left join to saved trials to find unsubmitted rounds. The initial signal buffer can include unseen draws. |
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
  treating any configured base pay as settled. All monetary fields are in USD. Japanese screens display the settled cent amounts in whole yen at the configured conversion of 150 yen per dollar.

For new rounds, `stake_arm` identifies the assigned prize menu. Use `stake_level` and `stake_amount` for the within-participant level and dollar value. `payoff_rule` distinguishes `multiplicative` and legacy `linear` trials. For the former, verify `prize_at_stop` using `prize_before_discount`, `discount_factor` and `signals_observed_count`. `prize_reduction_total` is the decline in the potential correct-choice prize. Wrong answers pay zero. The fixed-fee fields are blank. `signals.csv` and `committed_revisions.csv` report `remaining_prize` for each step. Any extra prefetched signals in `signals_generated` should be excluded from analyses of available evidence. Use `signals.csv` for the displayed sequence.

`net_signals_b` counts B minus A. For legacy records `relative_signal_cost` divides the fee by the stake. `choice_report_mismatch` is blank at a 50/50 report. Use `is_practice` to exclude practice data. Archive the raw CSVs privately because they include external identifiers and hidden outcomes.
Use a CSV parser for fields containing JSON and load IDs as strings.

Run `npm run build` followed by `python3 -m unittest discover -s tests -v` to test the
payment rules, stream refills, submissions and protected exports against isolated local sessions and a paginated REST fixture.

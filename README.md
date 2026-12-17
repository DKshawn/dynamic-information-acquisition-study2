# Study 2: Dynamic Belief Revision (Web Experiment)

Next.js (TypeScript) + Supabase web implementation of the simplified two-state, two-action sequential learning & belief-revision experiment.

## Design Highlights
- **Two possible winners**: Prior strength is 50%, 70% or 80%, with the favored card randomized. Each signal independently matches the winner with probability 70%. There is no signal-count limit. Participants may choose before seeing a signal.
- **Choice bonus**: Select one main round at random. An incorrect choice earns zero. A correct choice earns `W * 0.978 ** n` dollars for `n` displayed signals. Each signal reduces the remaining prize by 2.2%. Time and probability clicks alone leave it unchanged. Compute from the starting prize and round once to cents. A very long trial can round to zero and still continue. The fixed participation fee and forecast award are separate.
- **Balanced enrollment**. Cross the prize menu (`lower` $3/$6 or `higher` $6/$12) with the forecast incentive. Within each study ID and version, assign each new registration to a least-populated cell, breaking ties randomly. This produces shuffled blocks of four from an empty cohort. Existing assignments count, including dropouts. Completion counts can differ. Missing study IDs share one cohort.
- **Within-subject factorial design (36 main trials + 3 practice)**:
  - Prior strength: `0.50`, `0.70`, `0.80`
  - Supply mode: `fast` (`1.0s`), `slow` (`4.0s`), `self_paced`
  - Stake level: `low` or `high` within the assigned menu
  - 2 condition-matched repetitions (`rep_set` 1 & 2), fully randomized order per participant. For each mode × stake pair, include two 50/50 rounds and both directions of 70/30 and 80/20. Each strength occurs 12 times. The three practice rounds cover 50%, 70% and 80% in order. C01–06 retain 50%, C07–12 retain 80%, and C13–18 add 70%. Use `planned_main_rounds` in participants, trials and trial_schedule exports to distinguish 36-round schedules from existing 24-round sessions.
- **Forecast treatment**: `incentivized` (decoupled BSR belief bonus on a separate random trial with a preselected signal number) vs `no_incentive` (flat completion bonus).
- **UI & Logging**: Starting probabilities, one history of numbered signals and the signal accuracy, click-to-set probability bar initialized at the trial's prior (no 0/100 auto-submit), independent `Stop & Choose Card A / B` buttons, millisecond `performance.now()` timestamps.

### Signal stream

The server stores the full schedule. It only sends the current round with no signal letters. The browser fetches four letters at a time for the active round and refills the buffer from `/api/trial/signals` before depletion. Requesting a buffer does not display or charge for signals. For a new round, signal `step` (one-based) is determined by HMAC-SHA256 with the session seed as UTF-8 key and the UTF-8 message `signal-v1:{practice|main}:{trial_index}:{step}`. The first four bytes read as a big-endian unsigned integer divided by 2^32 are compared to the signal accuracy. A lower value produces the winner. Both refills and submissions use that sequence. The seed and hidden winner remain server-side during play.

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
- In development, `?preview=guide&stakes=higher&lang=ja` starts at the instructions. Pass the quiz to try all 3 practice and 36 main rounds in memory. The preview creates no participant, saves no data and ends without a payout.

## Connecting Supabase (Before Vercel Deployment)
1. Use `supabase/schema.sql` for a new database or `supabase/study2_upgrade.sql` for an existing three-table deployment. The transactional upgrade retains old sessions and allows zh, en and ja. The identity index only applies to the new study version. **Before deploying the balanced start route**, also run `supabase/balanced_enrollment.sql` once on new and existing databases. It adds the service-only enrollment function and count index. Missing RPC support blocks new registrations to prevent unbalanced fallback.
2. Copy `.env.example` to `.env.local` and fill:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `ADMIN_TOKEN` (recommended before deploying publicly)
3. Reapply `supabase/balanced_enrollment.sql` for the updated base fee. Set the server variable `PROLIFIC_COMPLETION_URL` for a single study or `PROLIFIC_COMPLETION_URLS` to a JSON object mapping each study ID to its own Prolific redirect URL. The map takes precedence. Redeploy and verify the return button in Prolific preview before recruitment.

## Prolific pilot

- Set the fixed reward to USD 3 and the provisional estimated duration to 18 minutes (reassess after the pilot). For the English pilot use `?lang=en&PROLIFIC_PID={{%PROLIFIC_PID%}}&STUDY_ID={{%STUDY_ID%}}&SESSION_ID={{%SESSION_ID%}}`. Language is fixed at entry. The Japanese interface displays yen at 150 JPY per USD. The payout ledger stays in USD.
- Local visual previews use `?preview=guide&PROLIFIC_PID=DEMO&lang=en&step=welcome` or `step=quiz`. They write no study records.
- On Prolific the second incorrect answer to the same question ends the quiz. The participant log preserves the question and time. In participants.csv, `return_requested` records an instruction to return, not a confirmed platform return.
- Reopen the same link in the original browser within 24 hours. Recovery needs browser storage and the original study, participant and submission IDs. The site uses a random local credential. Avoid sharing this browser profile.
- In the admin CSV section, enter one study ID to download `prolific_bonus.csv`. It contains `submission_id,bonus_amount` in USD for positive settled bonuses only. Match submissions against the Prolific export and remove previews and any already paid rows. Copy only the data rows into Bulk bonus payment. This feature does not execute or track payments.

## Analysis exports

Sign in at `/admin` and open **CSV downloads**. Each link requests
`/api/export?format=csv&table=<name>` using the admin session. The recent trials
and events previews show 30 rows each. CSV downloads page through the full tables.
For reproducible joins, download the set after submissions have finished. The
files are separate requests and can reflect different times during a live study.

| File | Row unit | Key fields and uses |
| --- | --- | --- |
| `participants.csv` | One session, including incomplete sessions | Assignment, viewport, display currency, language history, consent, per-item quiz responses, both bonus draws, payment, random seed, full schedule and payout JSON |
| `trials.csv` | One saved practice or main round | Conditions, generated and observed signals, individual probability clicks, revisions, stopping time, choice, payoff, Bayesian benchmark, incentive arm and selected bonus flags |
| `trial_events.csv` | One lifecycle event | Include attempts without a saved trial. Order each attempt by `sequence`. |
| `trial_schedule.csv` | One assigned round | Left join to saved trials to find unsubmitted rounds. The initial signal buffer can include unseen draws. |
| `signals.csv` | One displayed signal | `step`, `signal`, `arrived_at_ms` and posterior `bayesian_b`. Rounds with zero signals stay in `trials.csv`. |
| `slider_events.csv` | One raw slider event | Every click, including unchanged reports. New rounds use commit events only. |
| `committed_revisions.csv` | One change to the effective forecast | Previous and new values, signed change and posterior at the recorded signal step |

Join `participants.id` to `participant_id`. Match planned and saved rounds on
`participant_id, is_practice, trial_index`. Include `attempt_id` when linking events
to a submission. Practice and main rounds both start at 1. Use the within-file
`sequence` to break timestamp ties. Use `signal_step` for the evidence available at
each slider action. The local preview can have blank database-generated IDs.

### Session recovery and quality checks

- In study2-v2, the start request is replayable from the same tab. A second registration with a different nonce, the same study ID and the same trimmed, case-insensitive participant ID is blocked. After consent the language and currency display are fixed. Use the development guide for repeated previews.
- The first two quiz items cover bag composition given the winning card and signal accuracy (`bag_mix`), then sampling with replacement (`replacement`). The historical `q1` and `tilt` columns refer to different questions about inference. Item 4 (`prize_drop`) asks what reduces the prize. The older `q3` compared two signal speeds. Both arms now answer the same question about what the bar represents (`slider_meaning`). The older `q5_inc` and `q5_noinc` tested bonus rules. Keep these results separate.
- Each new participant gets one independent random permutation per question, stored in `client_context.quizOrder`. The server maps the submitted display position to the canonical option in the translation file. Reloads and retries reuse the same order. Pre-existing sessions without an order keep their fixed layout.
- In participants.csv, `quiz_order_randomized` identifies randomized sessions. For each current question, `*_option_order` lists original option IDs in display order, `*_correct_option_id` and `*_correct_position` identify the key, and `*_first_option_id` gives the first original choice. `*_selected_positions` and `*_selected_option_ids` are parallel arrays for every attempt. These columns are one-based. In the raw quiz log, `answer` is the original option ID, `displayPosition` the choice on screen, `correctPosition` the correct location, and `optionOrder` the displayed order (all zero-based).
- Six items must be answered correctly before practice. For each item, *_first_answer uses option numbers 1 to 3, *_first_correct records correctness and *_responses counts submitted answers. quiz_responses stores the full ordered log with zero-based indices and server timestamps. quiz_attempts is one plus the number of wrong submissions for sessions that have started the quiz. Check quiz_passed_at separately.
- The minimum study viewport is 768 × 560 CSS pixels. Hidden tabs and smaller windows mask the active round and suspend its clock. Focus changes are logged independently. Keep the page open and reload in the same tab to recover. Local checkpoints use sessionStorage and can be lost on closing the tab, clearing storage or exhausting its quota.
- trial_events carries viewport dimensions, signal_shown (signal), report_click (report_b), buffer_ready (buffer_through), buffer_wait/end, interruptions, attempt_resumed and terminal events. Elapsed time includes interruptions. Active time excludes pauses and freezes at first choice. Browser delivery of events on exit is best effort. Check for missing sequence numbers. For interrupted rounds, inspect the event log before using the sample. Never treat buffered letters as observations.
- occurrence is the chronological appearance of a main condition. rep_set is assigned before shuffling. clicked and revised distinguish an unchanged click from an untouched default.
- A lost response retries the frozen first decision. The server rejects out-of-order rounds and inconsistent reports. Settlement requires the complete schedule. A conditional update returns one persisted result even for concurrent requests.

### Reproducing rewards

- Use `choice_trial_index` and `belief_trial_index` with **main rounds only**.
  The database columns `choice_bonus_trial_index` and `belief_bonus_trial_index`
  are also exported. The `choice_trial_*` fields describe the selected card choice.
- For new sessions the server privately draws a one-based signal number at enrollment
  (stored as `client_context.bsrTarget`). Only the incentivized arm uses it.
  The normal payout JSON and both participant and selected trial CSV rows include
  `bsr_method=geometric_signal`, `bsr_step_probability` (p = 0.30) and
  `bsr_target_step` (K with probability p(1-p)^(K-1)). There is no upper cutoff.
  Check `bsr_eval_step = min(bsr_target_step, bsr_observed_count)`.
  `bsr_used_fallback` is true when K exceeds the count, including zero signals.
  Starting at `prior_b`, apply committed revisions in order through
  `signal_step <= bsr_eval_step`, including ties in milliseconds. The last
  change is identified by `bsr_report_step` and `bsr_report_time_ms` (blank
  if the initial position still applies without a revision). The time field
  `belief_eval_time_ms` applies only to legacy `uniform_time` sessions,
  where the filter is `t_ms <= belief_eval_time_ms`. The result is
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

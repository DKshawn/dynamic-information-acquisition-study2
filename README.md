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
- Local Data Inspector & CSV export: `http://localhost:3000/admin`. Set `ADMIN_TOKEN` to unlock the inspector, then use **Recent Trial Events** or download `trial_events.csv` for the event log.
- Test specific arm locally: `http://localhost:3000/?arm=incentivized` or `?arm=no_incentive`

## Connecting Supabase (Before Vercel Deployment)
1. Create a Supabase project and run `supabase/schema.sql` in the SQL Editor. Run the updated schema on an existing project before deploying the trial event logger.
2. Copy `.env.example` to `.env.local` and fill:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `ADMIN_TOKEN` (recommended before deploying publicly)
3. When ready to connect Prolific, set `NEXT_PUBLIC_PROLIFIC_COMPLETION_URL` and pass `?PROLIFIC_PID={{%PROLIFIC_PID%}}&STUDY_ID={{%STUDY_ID%}}&SESSION_ID={{%SESSION_ID%}}` in Prolific's study URL.

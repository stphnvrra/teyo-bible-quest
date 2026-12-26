# Bible Quest full game repair prompt

Act as the lead engineer and game UX designer for this repository. Deliver a complete, cohesive, playable Bible learning game. Use at most two focused subagents (UI/runtime and backend/database) where parallel review saves time. Integrate their findings yourself.

## Project identity

- GitHub CLI account `stphnvrra`
- Repository https://github.com/stphnvrra/teyo-bible-quest
- Vercel project `teyo-bible-quest`
- Supabase project reference `ovqfrjgtyvlwxhcyuvfd`

Verify these against connected accounts and local Git configuration. Never expose secrets. Follow AGENTS.md branch safeguards. Inspect and preserve existing edits. Stop before implementation on the primary branch and propose a dedicated branch for approval. Pushing, opening a PR and merging each require separate explicit approval immediately before the action.

## Audit and implementation

1. Inventory every route, API, component, database migration and user journey. Read installed Next.js guides under `node_modules/next/dist/docs/` before coding. Inspect actual Supabase schema, policies, functions and migration history using read-only access first. Compare deployed configuration with local files. Record discrepancies and avoid production data changes without authorization.
2. Fix username and password authentication end to end. Show no email fields or email-based login, registration, recovery or profile requirements. If Supabase Auth needs an internal identifier, design a server-controlled unique mapping with no user-facing email, prevent collisions and enumeration, preserve existing accounts through a migration, and document a secure password recovery strategy. Enforce validation, session cookies, logout, rate limits and authorization.
3. Fix quiz configuration transport, topic and difficulty filters, count and mode handling. Persist the exact question set per session. Validate answers on the server, bind submissions to owned active sessions and prevent duplicate awards. Resolve failed saves with visible retry and prevent completion until saves settle. Avoid double awards at completion. Handle daily challenges and practice mistakes according to actual history.
4. Fix matching response shape, missing session data, topic filtering and item IDs. Persist selected pairs and validate matches server side. Use server-derived totals and score, handle repeated submissions and incomplete games, and prevent replay of completion. Remove answer keys from ranked responses. Support instant feedback through validated responses.
5. Repair SQL migrations and ordering, including duplicate 004 versions, undeclared variables and conflicting award_user_xp signatures. Design transactional, idempotent XP awards tied to verified gameplay. Restrict function execution and direct writes, audit RLS and SECURITY DEFINER functions, protect against arbitrary XP, cross-user access and client edits of scores or admin flags. Review existing data and migration safety before applying anything remotely. Maintain consistent level thresholds and leaderboard ranking.
6. Make every screen feel like one game. Audit landing, login, register, dashboard, quiz, matching, daily, achievements, leaderboard, history, settings and all loading/error/empty states. Build consistent typography, colors, spacing, cards, buttons, progress, reward feedback, navigation and responsive layouts. Include clear game entry, objectives, correct/incorrect feedback, completion and replay. Respect reduced motion, keyboard access, focus, contrast and sound settings. Ensure every visible button and link works or clearly explains its disabled state.
7. Inspect audio lifecycle, duplicate effects, stale closures, race conditions, navigation and session reset. Fix incorrect time tracking and ensure user stats refresh consistently. Review question data for validity, duplicates, ambiguous answers and scripture references.

## Verification and delivery

Run type checking, lint, relevant unit/integration checks and production build. Exercise the app in a browser across desktop and mobile. Visit every route and click every available control, including invalid inputs, back navigation, audio settings, signup/login/logout, quiz and matching completion, retries and empty states. Use disposable accounts and a safe environment for writes. Verify database authorization and idempotency with multiple users and concurrent submissions. Check accessibility and screenshots for layout consistency. Record what was actually tested and any failures.

Deliver a route and button coverage checklist, database migration and rollback guidance, environment variable names without values, a list of changed files, verification results and remaining blockers. Do not claim production verification without evidence. Follow separate Git approval gates for push, PR and merge.

## Evidence and skill guidance

The connected Supabase project reported healthy with RLS enabled on all 11 public tables, zero rows in the table summary, and only `001_initial_schema` in migration history. Verify this state again before planning seed and migration rollout. The Vercel project reported a ready production deployment at https://teyo-bible-quest.vercel.app. Confirm the deployment commit and environment against Git before relying on local code.

Use the installed `frontend-ui-engineering` skill for design tokens, responsive layouts, accessible controls and component states. Apply `vercel:react-best-practices` and `vercel:verification` where relevant. Use `supabase:supabase` and `supabase:supabase-postgres-best-practices` for schema, RLS and migration review. Read the applicable SKILL.md files before applying them. Keep the existing arcade identity and use its assets consistently.

The public landing page was opened and its Game Modes, How to Play and Leaderboard links were clicked. Leaderboard led to login. The browser reported console errors. Authenticated routes and controls still require a complete click audit with a disposable account. The local dev server could not bind its port in the current sandbox.

Inspect the profile policies for writable admin flags, question answer exposure, both XP function overloads and their grants. The matching preload returns index based IDs and answer mappings, and the matching page expects a missing session object. The quiz preload reads JSON while the page sends query parameters. The daily page appears to be a placeholder. Reconcile advertised modes, coins, rewards and power-ups with actual capabilities. Seed approved questions and achievements through a reviewed, repeatable process after checking the target database.

## Required interaction inventory

- `/` — brand, Game Modes, How to Play, leaderboard link, login and registration CTAs. Public leaderboard currently links to login. Verify intended destination and explain access requirements.
- `/login` and `/register` — username and password, visibility toggles, validation, submit, navigation, avatar controls if present. Public login visibility toggle and account creation link were clicked successfully. Check browser console and hydration errors.
- `/dashboard` — mode cards, navigation, profile and player stats, reward counters, daily entry and responsive menu. Confirm coins have their own real balance if advertised.
- `/quiz` — mode and topic query parameters, every answer type, feedback, next, finish, replay, exit, retry and sound. Check pending saves and network failure.
- `/matching` — both columns, incorrect selection reset, matched states, completion, replay, exit, topic filtering and XP.
- `/daily` — implement the daily challenge journey and completion rules; replace placeholder navigation with real challenge state.
- `/leaderboard`, `/achievements`, `/history` — loading, empty and populated states, navigation, ranking and earned status, pagination if present.
- `/settings` — audio controls, account settings, save and logout. Resolve disabled controls or explain their availability.
- Inspect `ConnectLetters`, power ups and all other components for reachable functionality. Implement advertised modes or remove misleading entry points until ready.

For each control record the route, action, expected result, observed result and any blocker. Include mobile and keyboard navigation. Use browser automation with safe test accounts in a local or staging environment for authenticated writes. Review deployed public errors and verify whether deployed code matches the working tree. Do not create production accounts or mutate live data as part of an audit.

## Mobile first design requirements

Design for players using phones first. Start at 320–390 CSS pixels and progressively enhance for tablets and desktops. Use the frontend UI engineering skill to define shared tokens and reusable components. Keep primary actions within thumb reach and use touch targets at least 44 by 44 CSS pixels. Avoid horizontal scrolling, clipped text, tiny labels and controls hidden behind fixed navigation. Account for safe area insets, dynamic browser chrome, landscape orientation and the on-screen keyboard.

Use a compact game header, clear progress, readable question text and stacked answer choices. Matching must work with taps on either column or a sequential selection layout. Provide visible selected, correct and incorrect states with text or icons as well as color. Make feedback and completion actions reachable without accidental double taps. Keep animation lightweight, respect reduced motion, and ensure audio is optional.

Verify at 320, 375, 390, 768 and desktop widths, including portrait and landscape, keyboard navigation and slow connections. Capture screenshots of key states and inspect them for overflow, overlap and consistency. Check actual touch interactions and all controls using a safe authenticated staging session.

The deployed protected routes `/dashboard`, `/quiz`, `/matching`, `/daily`, `/leaderboard`, `/achievements`, `/history` and `/settings` were each opened and redirected to login when unauthenticated. Their authenticated controls have not been clicked in production. Complete that audit in staging with a disposable account.

## Control acceptance details

- Registration has multiple steps, password and confirmation visibility, back navigation, and avatar upload. Exercise invalid files, compression failures, duplicate usernames, and successful session creation. Do not ask for an email anywhere in the interface.
- Settings has profile, sound, security and account tabs. Exercise saves, password visibility and change, logout and account deletion confirmation. Review disabled controls and define their real behavior. Protect destructive actions with clear confirmation and reauthentication where appropriate.
- Leaderboard includes consent, period selection, retry and pagination. Verify privacy defaults and consistent ranking for ties. History has quiz and matching tabs. Check both with empty and populated accounts.
- Verify all game mode links from the dashboard, including back navigation and direct URLs. Test repeated taps and interrupted requests on slow mobile connections. Prevent duplicate submissions and show actionable errors.
- Establish acceptance criteria before editing. Work in phases with a shared checklist. Keep a single coordinator and at most two reviewers. Use `frontend-ui-engineering` for UI work and `supabase:supabase` plus `supabase:supabase-postgres-best-practices` for database work. Read current installed guidance and relevant provider documentation before changing APIs. Record the actual route and control coverage in the final report.

## Security acceptance cases

- Attempt to call every XP RPC as anonymous and as another player. Verify grants for every overload and reject arbitrary deltas even for the owner. A player must never be able to mint XP directly.
- Attempt to change `profiles.is_admin`, session scores, answer correctness and stats through the Data API. Check grants and RLS together. Keep privileged credentials exclusively on the server.
- Verify questions and matching pairs do not expose answer keys through any public endpoint or table access. Use opaque random item IDs and store the mapping server side.
- Submit an unrelated question, another player's session, a repeated answer, and a completed session. Verify rejection or safe idempotent response. Simulate concurrent completion and connection loss after commit.
- Design username normalization and uniqueness consistently. Decide how existing synthetic Auth identifiers are handled. Document the recovery policy for accounts without email and never expose internal identifiers in player UI.
- Check whether the deployed schema actually contains the expected functions and policies. Local migration files can differ from applied migrations. Reconcile migration history without rewriting already applied production migrations.

## Player experience and visual production

Design the game around a complete player journey. A new player creates an account, learns the controls in a short skippable tutorial, chooses a mode, sees the objective and reward rules, plays a round, receives helpful Scripture feedback, sees results, and chooses to replay or return home. Returning players should see a clear next action, recent progress and a daily goal. Provide accessible help and a way to leave a round with a clear explanation of progress loss.

Create a consistent visual direction using the existing TEYO mascot, Bible illustration and arcade branding. Establish shared tokens for color, type, spacing, shape, elevation, icons and motion. Define default, pressed, focused, disabled, loading and error states for each interactive component. Use hierarchy to distinguish the main action from secondary actions. Keep game screens uncluttered and readable on phones.

### Artwork

- Generate original background art for the landing page, game lobby, play screen and results. Use warm illustrated Bible adventure environments, parchment, stone arches and subtle landscape layers. Keep question and button areas quiet enough for high contrast text.
- Generate a consistent set of mascot poses, badge frames and reward illustrations for XP, levels and achievements. Use the same character proportions, lighting and palette. Place decorative art behind content and provide meaningful alternative text only for informative images.
- Produce optimized mobile and desktop assets with responsive sizes, modern image formats and fallbacks. Avoid baking UI labels into images. Reserve image dimensions to prevent layout shifts. Verify asset rights and inspect each image at phone size. Preserve fast loading with lazy loading for below the fold artwork.

### Feedback and motion

- On answer selection, show a short pressed state and a clear result with a Scripture reference and explanation. Keep feedback readable until the player advances. Show incorrect answers kindly and offer a learning cue.
- On XP award, animate a small reward indicator toward the progress meter only after the server confirms the award. Update the meter from authoritative totals. On level up, show a brief celebration with the new level and a dismissible summary.
- Add subtle transitions for matching pairs, streak milestones, badge unlocks and round completion. Use lightweight CSS transforms and opacity, prevent layout shifts, and cancel animations when navigating away. Respect reduced motion and sound preferences. Provide equivalent static feedback.
- Design a result screen with score, correct answers, earned XP, new achievements and a clear replay action. Avoid promising coins, power ups or streak rewards until their rules, persistence and controls are implemented.
- Define fair daily challenge resets and streak rules, including timezone behavior. Explain eligibility and completion. Show remaining attempts or a completed state when applicable. Practice mistakes should draw from the player's actual incorrect answers.

### Mobile usability gaps to close

- Provide a consistent compact header and bottom navigation with active states and safe area padding. Hide navigation where it competes with gameplay and provide a clear exit. Ensure the last answer and next button remain reachable on short screens.
- Make match selection possible without dragging. Support long Scripture text, large text settings, screen readers, keyboard focus and clear announcements. Test touch targets and avoid hover only actions.
- Handle weak connections, loading, empty question banks, failed saves, expired sessions and retry without losing a confirmed result. Prevent rapid taps from generating duplicate requests. Show a clear pending state before advancing.
- Verify first time, returning player, no progress, high progress, failed request and offline interruption journeys at narrow phone widths. Review screenshots for contrast, clipping and visual consistency.

## Authenticated production observations

A supplied player account successfully signed in on the deployed site. Credentials are intentionally excluded from this document. The dashboard displayed game cards, profile progress, recent activity and navigation. The daily screen displayed a coming soon message. Matching reached the generic error screen after loading. Quiz displayed a question, accepted an answer and showed XP feedback and a Next Question action.

History tabs switched between quizzes and matching. The displayed entries included Invalid Date, missing score values and NaN:NaN durations. Repair API field mapping, validate dates and durations and show a safe fallback for missing data. Settings tabs switched between profile, sound, security and account. Sound preview controls included disabled options. Review whether 2FA, data export and account deletion are actually implemented. Leaderboard exposed period filters. Verify each filter after loading.

The production site may differ from the local schema and connected database. Confirm which environment the deployed app uses before attributing these observations to a specific project. The live quiz interaction may have recorded progress on the supplied account. Do not place account credentials in code, logs or deliverables. Destructive account actions were not executed. Complete remaining interaction coverage in staging with a disposable account.

## Free plan budget and deployment

The owner uses free plans on Vercel and Supabase. Treat monthly usage as a release constraint. Before release, check the current official plan limits and the actual project usage dashboards. Record the date, metric, quota, usage and remaining headroom. Do not assume limits from memory or enable paid services. Include Vercel function invocations, execution time, transfer, image optimization and build usage, plus Supabase database size, egress, authentication, storage and realtime usage where applicable.

Estimate monthly usage for 10 concurrent players and plausible daily activity. State assumptions about sessions per player, questions per session, requests per answer and asset sizes. Include peak and growth estimates, free plan eligibility and any uncertainty. Set conservative request budgets and alerts where supported. Cache public assets and safe public content, paginate history and rankings, avoid polling and duplicate requests, and optimize images. Never cache private player responses across users. Prefer existing free resources and document tradeoffs when limits approach. Keep production credentials out of load scripts.

## Ten player concurrency and release audit

Run a repeatable load scenario against local or isolated staging infrastructure using 10 distinct disposable accounts. Use a bounded duration and request rate. Do not load test production without explicit authorization. Measure a baseline, then ramp to 10 simultaneous players and sustain overlapping quiz and matching sessions. Include login, answers, completion, dashboard, history, leaderboard and daily challenge. Test duplicate taps, retries, dropped responses, expired sessions and simultaneous completion. Use separate accounts to check isolation.

Capture request counts, error rates, latency percentiles, timeouts, database contention and resource consumption. Check that answers, XP, scores and achievements remain correct after retries and parallel requests. Set explicit acceptance thresholds before testing and record observed results, failures and fixes. A successful ten player run does not guarantee unlimited capacity. Document the tested environment and any gaps between staging and production.

After implementation, run the complete route and control audit on phone and desktop widths, accessibility checks, automated regression tests, type checking, lint and a production build. Inspect screenshots, console errors and network failures. Verify migrations against a disposable database and test rollback or recovery procedures. Review security and usage estimates before release. Prepare a rollout and rollback plan with monitoring of errors, latency and quota usage. Require separate authorization for pushing, creating a PR, merging or deploying. Do not promise zero errors.

## Mobile deployment observation

At a 390 pixel viewport, dashboard links opened quiz, matching, daily, history, leaderboard, achievements and settings. Some pages were still loading when sampled. Repeat checks after hydration and inspect actual rendered controls and screenshots. Settings sound preview included a disabled Level Up control. Review disabled states and explain them or implement the intended behavior.

## Official budget references

Check the current [Vercel limits](https://vercel.com/docs/limits), [Vercel pricing](https://vercel.com/docs/pricing), [Supabase pricing](https://supabase.com/pricing) and [Supabase usage guidance](https://supabase.com/docs/guides/platform/manage-your-usage/egress). Limits and enforcement can change. Check the actual team and organization dashboards before estimating available capacity.

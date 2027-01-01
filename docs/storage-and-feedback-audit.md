# TEYO Bible Quest storage and feedback audit

## Outcome

Implemented account-scoped display caching, preference synchronization, server-based game restoration, shared notifications and contextual loading layouts. The gold, yellow, navy and cream identity and existing artwork remain in use. Supabase remains the authority for authentication, scores, XP and unlocks.

## Storage inventory

| Data | Authority | Client storage and policy |
| --- | --- | --- |
| Authentication | Supabase Auth | Provider-managed session cookies. No application-managed password or token copies. |
| Music and sound | Browser preference | Local storage, with existing playback restrictions respected. |
| Reduced motion | Browser preference and OS setting | Local storage for an explicit choice. OS preference used where applicable. |
| Quiz and matching | Supabase sessions and quest RPCs | Restore confirmed state and original arrangement from the server. No local answer keys or authoritative offline scores. |
| XP and levels | Supabase game RPCs and progress | Account-keyed query data, refreshed after confirmed changes. |
| Profile | Supabase profiles | Account-keyed query data and a short-lived IndexedDB display snapshot. Embedded photos are excluded from the snapshot. |
| Leaderboard | Supabase | Query cache keyed by relevant filters and account, invalidated after changes. |
| History | Supabase sessions | Account-keyed query cache, invalidated after completion. |
| Static artwork and code | Deployed assets | Next.js and HTTP caching. No custom service worker or authenticated HTML cache. |

## Cache and privacy

- IndexedDB uses database `teyo-ui-cache`, version 1, store `player-snapshots`, keyed by `userId`. Records include a schema version, timestamp and selected player summary fields. The display TTL is five minutes.
- Invalid, expired and mismatched records are discarded. Blocked upgrades, unavailable storage, transaction errors and timeouts fall back to the network. Old records are removed during writes. Browsers can evict storage independently.
- Logout and account changes clear account-specific query data and snapshots. Generation guards prevent an earlier in-flight write from restoring a cleared snapshot. Cross-tab signals carry only a change type and nonce.
- API routes receive `Cache-Control: private, no-store`. Confirmed mutations invalidate affected queries. Other tabs refresh their data on change signals. Local preferences survive sign-out.
- Game submissions and rewards remain server-controlled. A failed or interrupted submission can be retried through the existing game flow. The interface does not claim a reward before confirmation.

## Feedback and loading

The shared toast provider supports success, information, warning, error, XP, achievement and level-unlock messages. It limits visible items, deduplicates active messages, supports dismissal and retry actions, and pauses dismissal while hovered or focused. Errors remain until dismissed or resolved. Offline and reconnect events have distinct messages.

The quest RPC returns `unlockedLevel` only on the first successful pass. A row lock serializes concurrent completions at the same level. Replay navigation still uses `nextLevel`. A retried completion does not emit the event again, so a lost first response can miss the toast. Progress remains saved.

The [file inventory](storage-and-feedback-files.md) lists the current working-tree changes, including changes that predate this audit.

Route skeletons reflect dashboard, game, list and form layouts. Inline spinners cover pending actions. Status and alert roles announce meaningful state, decorative placeholders are hidden, and reduced-motion styling removes decorative animation. Devotional lines come from a central editable collection and are not presented as verse quotations.

## Verification

- `npm test` passed 181 tests across 33 files.
- `npm run test:quest-db` passed against a disposable PostgreSQL cluster using the actual migrations and RPCs. It covers first pass, retry, replay, failure and concurrent completions.
- An opt-in live browser smoke test passed login and six read-only routes at 390, 768 and 1440 px against the connected Supabase project. Login creates an Auth session and updates the login rate limiter. The test does not submit game answers or modify player progress.
- `npm run test:e2e` passed eight Playwright scenarios using isolated local identity and API fixtures. Coverage includes protected route loading and reload at 390, 768 and 1440 px, browser history, signup and login, logout across tabs, preference sync, quiz and matching resume, offline/reconnect, failed requests and retry after a lost response. Additional width checks cover 320, 430, 1024, 1280 and 1920 px.
- `npm run typecheck` and `npm run check:css` passed.
- `npm run lint` passed with 30 warnings and zero errors. Generated test build artifacts are excluded.
- `npm run build` passed with the production Turbopack build.
- Supabase MCP applied `20270101100548_report_first_quest_unlock` to production. Read-back confirmed the event field and service-role-only execution. Existing player records were not modified by the migration.

## Screenshots

- [Mobile dashboard](screenshots/storage-feedback-audit/dashboard-390.png)
- [Tablet dashboard](screenshots/storage-feedback-audit/dashboard-768.png)
- [Desktop dashboard](screenshots/storage-feedback-audit/dashboard-1440.png)
- [Mobile loading](screenshots/storage-feedback-audit/loading-mobile.png)
- [Mobile offline notification](screenshots/storage-feedback-audit/offline-dashboard-mobile.png)
- [Mobile login](screenshots/storage-feedback-audit/login-mobile.png), [tablet login](screenshots/storage-feedback-audit/login-tablet.png), [desktop login](screenshots/storage-feedback-audit/login-desktop.png)

Dashboard screenshots use the isolated browser fixture. Screenshots do not establish production database behavior.

## Limitations

- The full browser game suite uses isolated fixtures. Real game writes and concurrent transactions were tested in local PostgreSQL. The live smoke test covers read-only navigation after login, and does not exercise production game writes, email verification or account switching. The application has no standalone password-reset or verification page to test.
- Offline gameplay is not authoritative and no durable offline answer queue was added. Reconnect and retry require the server.
- Browser storage may be cleared or blocked. Cross-tab signals depend on local storage availability. Browser autoplay restrictions still apply.
- The working tree also contains the separate why-voice-answerer directory, which is outside this release.

## References

- [MDN IndexedDB](https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API) and [transactions](https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API/Using_IndexedDB)
- [MDN storage quotas and eviction](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria) and [persistent storage](https://developer.mozilla.org/en-US/docs/Web/API/StorageManager/persist)
- [MDN Cache API](https://developer.mozilla.org/en-US/docs/Web/API/Cache)
- [React useSyncExternalStore](https://react.dev/reference/react/useSyncExternalStore) and [Suspense](https://react.dev/reference/react/Suspense)
- [W3C alert pattern](https://www.w3.org/WAI/ARIA/apg/patterns/alert/) and [MDN reduced motion](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@media/prefers-reduced-motion)
- [Supabase row-level security](https://supabase.com/docs/guides/database/postgres/row-level-security)

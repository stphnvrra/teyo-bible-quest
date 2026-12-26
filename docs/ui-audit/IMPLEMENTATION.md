# TEYO Bible Quest frontend overhaul

The overhaul covers all 11 user-facing routes. The backend, database, API contracts and deployment configuration remain unchanged.

## Changes

| Area | Implementation |
| --- | --- |
| Shell | Responsive sidebar, tablet rail, mobile navigation and More dialog |
| Landing and authentication | Illustrated quest hero, mode previews, responsive forms and clearer feedback |
| Dashboard and daily | Quest-focused dashboard, progress highlights, distinct modes and daily state |
| Quiz and matching | Shared play frame, accessible exit dialog, readable choices and text-based feedback |
| Achievements and history | Badge presentation, compact records and session filters |
| Leaderboard | Podium, responsive ranking list, period controls and existing consent actions |
| Settings | Profile, sound, security and account sections |
| Shared UI | Semantic colors, focus styles, reduced-motion support and route skeletons |

## Screenshots

Captured against an isolated local PostgreSQL and authentication fixture. Dynamic content is test data. Full-page screenshots use 390 × 844, 768 × 1024 and 1440 × 900 viewports.

| Route | Mobile | Tablet | Desktop |
| --- | --- | --- | --- |
| / | [Mobile](after/mobile-home.png) | [Tablet](after/tablet-home.png) | [Desktop](after/desktop-home.png) |
| /login | [Mobile](after/mobile-login.png) | [Tablet](after/tablet-login.png) | [Desktop](after/desktop-login.png) |
| /register | [Mobile](after/mobile-register.png) | [Tablet](after/tablet-register.png) | [Desktop](after/desktop-register.png) |
| /dashboard | [Mobile](after/mobile-dashboard.png) | [Tablet](after/tablet-dashboard.png) | [Desktop](after/desktop-dashboard.png) |
| /quiz | [Mobile](after/mobile-quiz.png) | [Tablet](after/tablet-quiz.png) | [Desktop](after/desktop-quiz.png) |
| /matching | [Mobile](after/mobile-matching.png) | [Tablet](after/tablet-matching.png) | [Desktop](after/desktop-matching.png) |
| /daily | [Mobile](after/mobile-daily.png) | [Tablet](after/tablet-daily.png) | [Desktop](after/desktop-daily.png) |
| /achievements | [Mobile](after/mobile-achievements.png) | [Tablet](after/tablet-achievements.png) | [Desktop](after/desktop-achievements.png) |
| /leaderboard | [Mobile](after/mobile-leaderboard.png) | [Tablet](after/tablet-leaderboard.png) | [Desktop](after/desktop-leaderboard.png) |
| /history | [Mobile](after/mobile-history.png) | [Tablet](after/tablet-history.png) | [Desktop](after/desktop-history.png) |
| /settings | [Mobile](after/mobile-settings.png) | [Tablet](after/tablet-settings.png) | [Desktop](after/desktop-settings.png) |

[Contact sheet](after-contact-sheet.png) · [Capture manifest](after/manifest.json) · [Baseline gallery](README.md)

## Verification

- TypeScript, production build and lint completed. Lint reports existing warnings.
- All 49 automated tests passed, including game interaction tests.
- All 33 screenshot captures reported no document-level horizontal overflow.
- Chromium checks at 320px and 1024px covered all 11 routes without horizontal overflow. Mobile navigation and settings tabs were exercised.
- Browser checks confirmed shared player and history query reuse and removal of IndexedDB snapshots on logout.
- Expired snapshots were discarded before refresh. Switching between two local accounts retained only the current account's snapshot.
- A complete quiz and matching round passed in Chromium against the disposable database, with no failed API responses.
- Keyboard dialog dismissal and focus restoration, reduced-motion preference, and history recovery after simulated network failure were checked.

Player snapshots remain account-scoped and expire after five minutes. Game requests remain authoritative and uncached. Physical-device testing, a complete assistive-technology audit and production deployment verification remain outside these local checks.

# TEYO Bible Quest — frontend overhaul prompt

## Objective

Audit and redesign the entire TEYO Bible Quest frontend into a premium, modern, responsive Bible adventure for church youth. Deliver a coherent game interface across every route and interaction. Preserve the TEYO identity and the existing gameplay contracts.

The backend is frozen. Do not modify API routes, database schema, migrations, authentication services, server scoring, Supabase configuration or deployment settings. Do not push, open a PR, merge or deploy without the applicable Git approval gates. Work on a dedicated feature branch.

## Visual direction

Use the screenshots and findings in this directory as the baseline. Propose and implement a restrained premium arcade art direction with navy and warm cream surfaces, TEYO gold as a signature accent, and distinct colors for quiz, matching, daily challenges and rewards. Preserve the brand wordmark and existing approved artwork. Review DESIGN.md before changing tokens and document the approved token changes.

Create shared semantic tokens for typography, spacing, radii, elevation, borders, color and motion. Give content a clear hierarchy, generous spacing and legible text. Use illustrated focal points and consistent Lucide icons where they help comprehension. Reuse the existing quest-world and scripture-reward artwork where suitable. Optimize image sizes, provide dimensions and meaningful alternative text, and avoid decorative clutter.

## Every route and state

- Landing — rebuild the hero and mode previews, ensure every CTA works, and remove claims about unsupported game modes.
- Login and registration — polished forms, accessible password visibility, clear errors, visible step progress, mobile keyboard handling and avatar preview.
- Dashboard — feature the next action, XP and level progress, streak, game modes, achievement previews and recent activity.
- Quiz — readable questions and choices, progress, selected/correct/incorrect states, explicit next and finish actions, retry and a reward summary.
- Matching — clear selection and matched states, compact layouts for narrow screens, long labels, retry and completion.
- Daily — distinct challenge lobby, UTC reset information and completion messaging when existing data supports it.
- Achievements — consistent badge artwork, earned/empty states and useful descriptions.
- Leaderboard — responsive rankings, period selection, pagination, consent and empty/error states. Use an accessible ordered list on phones and a richer layout where space permits.
- History — clear quiz/matching tabs, filters, completed and incomplete sessions, empty/error states and responsive cards.
- Settings — profile, sound, security and account sections, explicit save feedback, accessible confirmation for deletion, and preserved keyboard focus.

Audit every button, link, form, tab, modal and interactive card. Use one interactive element per action. Include hover, focus-visible, pressed, selected, disabled, pending, success and error states. Keep touch targets at least 44 CSS pixels where practical.

## Responsive behavior

Test at 320, 390, 768, 1024 and 1440 CSS pixels, including landscape and 200% zoom. Use a phone bottom bar with an accessible More entry, a tablet navigation rail and a desktop sidebar. Include access to history and achievements. Respect safe-area insets, avoid horizontal overflow and allow text to wrap. Use content-driven breakpoints and avoid fixed heights for text-heavy content.

## Motion and sound

Use short, consistent transitions for interaction feedback, roughly 100–150 ms for presses and 180–250 ms for navigation. Reserve 350–500 ms for meaningful rewards. Animate opacity and transforms where possible. Keep controls immediately usable during animation. Honor prefers-reduced-motion and existing sound preferences. Do not add flashing, autoplay audio or motion that shifts targets under a pointer.

## Navigation and caching

Build on the frontend query cache and short-lived, account-scoped IndexedDB player snapshots already introduced. Keep the app shell visible during navigation and replace blocking full-screen loaders with route-shaped skeletons or inline pending states. Reuse read-only queries, show stale data while refreshing, and invalidate affected queries after successful mutations. Prefetch safe navigation only on intent where useful.

Never cache passwords, tokens, answer keys or protected HTML in IndexedDB. Never prefetch, replay or persist game-start and answer mutations. Purge account-scoped snapshots and query data on logout or account changes. Treat server responses as authoritative. Provide offline and retry states. First game start may still wait on the existing server question-bank query, which remains outside the frontend freeze scope.

## Acceptance and verification

Capture before/after screenshots of every route at mobile, tablet and desktop widths. Check interactive states, keyboard navigation, contrast, reduced motion and no horizontal overflow. Test navigation back and forth, cache reuse, expiry, logout and account isolation, offline recovery, and quiz/matching completion using a disposable local fixture. Run typecheck, lint, tests and production build. Record actual results and remaining limitations. Do not claim a backend-dependent latency improvement without measuring it.

# Landing page design and verification notes

## Research and direction

The page retains TEYO's gold and yellow identity. Ivory reading surfaces alternate with dark, warm landscape sections. The hero leads into illustrated modes, a playable public question, a Scripture gallery, example progression, a three-step guide and an illustrative podium.

| Reference | Principle applied |
| --- | --- |
| [Apple](https://www.apple.com/) and [iPhone](https://www.apple.com/iphone/) | Lead with a large visual composition and reveal supporting sections progressively. |
| [Duolingo](https://www.duolingo.com/) | Give the public question immediate, encouraging feedback. |
| [BibleProject](https://bibleproject.com/) | Use illustrated biblical settings alongside Scripture references. |
| [YouVersion](https://www.youversion.com/) | Keep Scripture references legible and welcoming. |
| [Nintendo](https://www.nintendo.com/) | Introduce game modes through distinct visual previews. |
| [Linear](https://linear.app/) | Use consistent spacing, typography and visible focus states. |
| [Stripe](https://stripe.com/) | Layer a product demonstration into the surrounding editorial content. |
| [Apple WebKit animation guidance](https://developer.apple.com/videos/play/wwdc2025/233/) | Prefer CSS animation and progressive enhancement for scroll effects. |
| [Reduced motion](https://web.dev/articles/prefers-reduced-motion) and [accessible motion](https://web.dev/learn/accessibility/motion) | Provide static alternatives and respect both system and in-app motion preferences. |

These references informed design principles. Their artwork and layouts were not copied.

## Artwork and rights

The ten WebP illustrations in `public/assets/landing/` were generated for this project using the image generation tool and optimized locally. They depict imagined settings and are not archaeological reconstructions. The coin, level emblems and step illustrations are original SVGs in the landing components. The existing TEYO logo remains in use. No third-party artwork was downloaded or licensed for this redesign. Generated artwork is subject to the image provider's applicable terms.

## Authentication and data

The landing shell is shared and contains no personal account data. The client requests `/api/landing/player` after authentication initialization. The server verifies the Supabase user and returns private, non-cacheable profile and progression data. Landing links preserve only allowlisted internal destinations through authentication. The public question and example progression run locally and never write XP or game attempts. The podium is explicitly illustrative.

The existing `quest_overview` RPC is used for saved attempts. The earlier resumable-quest migration must be present in the target database for those actions to work. This landing work introduces no database migration or production deployment.

## Original verification

Local browser checks covered Chrome, Firefox and Playwright WebKit at 320, 390, 430, 768, 1024, 1440 and 1920 pixels. They checked overflow, image loading, the demo, gallery, menu and reduced motion. An iPhone 13 WebKit emulation also passed. Chrome checks used an isolated local Supabase-compatible test service to verify resume, refresh, another tab and logout. An expired local session and an internal login redirect were checked separately. Physical Safari and a hosted preview were not tested.

A warm local development run recorded a 288 ms DOMContentLoaded event with 36 resource entries and the hero loaded. This is a development measurement and does not establish production performance.

Type checking, the production build and 74 unit tests passed. ESLint reported 35 warnings and no errors. A local smoke test of the compiled build verified the landing route, optimized hero, demo feedback and private no-store response headers. Next.js also reports the existing middleware convention deprecation.

At the time of the original audit, production still pointed to the previous main commit. Supabase advisors reported existing warnings about mutable function search paths, executable security-definer functions and disabled leaked-password protection, plus performance suggestions for RLS expressions and foreign-key indexes. No production settings or data were changed. Review the [security advisories](https://supabase.com/docs/guides/database/database-linter) and [password protection guidance](https://supabase.com/docs/guides/auth/password-security#password-strength-and-leaked-password-protection) separately before changing privileges.

## Landing page follow-up

[Compare live and local screenshots](landing-audit/index.html). The baseline is the deployed PR #6 commit 271eb01. Supabase lists migration 20261226092107. This follow-up changes only the landing experience and its tests and documentation. The authenticated screenshot uses local fixture data.

The live screen separated the mode illustrations from the playable question and gave little feedback about rewards. The new layout groups the modes first, lets visitors select and connect the two illustrated tiles, and shows the quiz result with a temporary demo balance. The gallery keeps the previous scene visible while the next image loads. Hover, keyboard focus, section reveals, coin motion, and the unlock sequence share the game's gold palette. The mobile hero stacks its actions below 461 px. The existing ten WebP files and SVG illustrations are reused.

Chrome checks covered 320, 360, 390, 430, 768, 820, 1024, 1280, 1440, 1920 and 2560 px. All images loaded and the page fit at each width. Chrome, Firefox and WebKit exercised quiz feedback, gallery navigation, reduced motion and the mobile menu. Local fixture checks covered resume, another tab, refresh, logout and expired sessions. Chrome checked the matching interaction, all five scenes, keyboard focus, guest destinations, animation and replay. Axe reported zero violations in the landing container at 320 and 1440 px with correct-answer feedback open. These checks do not cover physical devices or a manual screen-reader session.

The production build, type check and 75 tests passed. A quiz retry test timed out once during concurrent checks and passed with the default timeout on the full rerun.

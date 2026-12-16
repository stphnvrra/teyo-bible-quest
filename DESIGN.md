# TEYO BIBLE QUEST — Design System (Yellow-First)

Central reference for the TEYO BIBLE QUEST design system. All tokens live in
`src/app/globals.css` (Tailwind CSS v4 `@theme` block). Fonts are loaded in
`src/app/layout.tsx` via `next/font/google`.

## 1. Brand

- **Product name:** TEYO BIBLE QUEST
- **Audience:** Church youth / TEYO
- **Personality:** Youthful, friendly, colorful, energetic, faith-centered,
  encouraging.
- **Visual direction:** Colorful, playful, arcade-inspired. Bright yellow
  backgrounds, deep navy typography, blue interactive buttons, white content
  cards, colorful achievement badges, rounded game components.
- **Logo:** The official TEYO logo asset has **not yet been supplied**. A text
  wordmark (Fredoka) is used: "TEYO" renders as white text on a deep-navy chip
  (readable on yellow), "Bible" in deep navy, "Quest" in brand blue. When the
  logo arrives, place it at `public/teyo-logo.png` and update
  `src/components/layout/brand-wordmark.tsx`. Never recreate or distort the
  official logo.

## 2. Color Tokens — YELLOW-FIRST

Yellow is the dominant page background everywhere. White/cream cards carry
content. Navy is the text color. Never yellow text on white/yellow surfaces;
never white text on bright yellow.

### Brand palette

| Token | Hex | Usage |
|---|---|---|
| `brand-yellow` / `background` | `#FFD43B` | Dominant page background |
| `yellow-light` / `background-secondary` | `#FFE782` | Secondary yellow surfaces |
| `background-tertiary` | `#FFF1B8` | Tertiary yellow, progress tracks |
| `yellow-dark` | `#E8B900` | Borders, emphasis, hover borders |
| `deep-navy` / `text-primary` | `#17264A` | Headings, body text, nav |
| `navy-dark` | `#101B38` | Dark contrast panels |
| `brand-blue` | `#1646A0` | Secondary brand, "Quest" wordmark |
| `primary` / `teyo-blue` | `#2879D8` | Primary buttons & interactive |
| `primary-hover` | `#1F66BB` | Hover, links, focus rings |
| `brand-cyan` / `accent` | `#45C7E8` | Secondary highlights |
| `warning` / `brand-orange` | `#FF922E` | XP, rewards, streaks, coins |
| `success` / `brand-green` | `#8AD927` | Correct answers, progress |
| `danger` / `brand-red` | `#F04455` | Incorrect answers, destructive |
| `special` / `brand-purple` | `#9B75E8` | Special achievements, rare badges |

### Surfaces & foreground

| Token | Hex | Usage |
|---|---|---|
| `surface` | `#FFFFFF` | Content cards, question panels, answers |
| `surface-secondary` | `#FFF9E8` | Warm cream secondary surfaces |
| `surface-dark` | `#17264A` | Optional dark contrast panels |
| `text-primary` | `#17264A` | Navy headings & body |
| `text-secondary` | `#43516B` | Secondary text |
| `text-muted` | `#69758B` | Helper text, timestamps |
| `border` | `#E4C34C` | Card/input borders on light surfaces |
| `border-light` | `#F0E4B8` | Subtle dividers |

### Color distribution target

~55–65% yellow backgrounds, ~20–25% white/cream surfaces, ~10–15% navy text
and structure, ~5–10% blue/cyan/orange/green/purple accents.

### Usage rules

- **Yellow:** page backgrounds, landing, sections, selected game environments.
- **Navy:** headings, body, navigation text, icons, footer.
- **Blue:** primary CTAs, auth actions, selected nav, key interactive elements.
- **White:** question cards, answer panels, dashboard cards, forms, results.
- **Orange:** XP, bonuses, coins, streak highlights.
- **Green:** correct answers, completions, success, progress fill.
- **Red:** incorrect answers, validation errors, destructive actions.
- **Purple:** sparingly — special achievements, rare badges.

### Legacy palette compatibility layer

Existing pages historically used `slate-*`, `blue-*`, `green-*`, etc. These
scales are **redefined** in `@theme` to map onto the yellow-first palette
(e.g. `slate-950` → `#FFD43B` page background, `slate-800` → `#FFFFFF` cards,
`slate-700` → `#E4C34C` borders, `slate-400` → `#43516B` text). This keeps the
whole app on-brand without a class-by-class migration. **New code must use the
semantic tokens above.**

### Light/dark

The app is yellow-first with white cards (single theme). A dark contrast panel
token set (`surface-dark`, `navy-dark`) exists for specific components that
need it — do not rebuild full dark pages.

## 3. Typography

- **Display font:** `Fredoka` (`font-display`) — app title, page headings,
  category headings, achievement titles, game headings.
- **Body font:** `Nunito Sans` (`font-sans`, default) — body, questions,
  answers, navigation, forms, buttons.

| Weight | Usage |
|---|---|
| 400–500 | Body, secondary labels |
| 600 | Navigation, controls |
| 700 | Buttons (800 for primary CTAs), card titles |
| 800–900 | Page headings, game titles |

Scale (Tailwind defaults): `xs` 12 … `5xl` 48, `6xl` 60 for the desktop hero.
Use responsive classes / `clamp()` where appropriate. Body never below 14px;
quiz questions are `text-xl`–`2xl`.

## 4. Spacing

4px base scale. Page padding 16/24/32px (mobile/tablet/desktop, built into
`.page-container`). Card padding 16–24px. Section spacing 24–32px. Quiz answer
spacing 12px (`space-y-3`).

## 5. Radius & Shadows

| Token | Value | Usage |
|---|---|---|
| `rounded-sm` | 8px | Small labels |
| `rounded-md` | 12px | Inputs, buttons |
| `rounded-lg` | 16px | Cards, answer options |
| `rounded-xl` | 20px | Feature cards |
| `rounded-2xl` | 24px | Large game panels (`.game-card`) |
| `rounded-full` | — | Avatars, progress bars |

Cards: white background, 16–24px corners, subtle yellow border (`#E4C34C`),
soft restrained shadows. No glassmorphism, blur, or heavy gradients.

## 6. Buttons (`src/components/ui/Button.tsx`)

- `primary`: `#2879D8` bg, white text, weight 800, radius 14px (rounded-md),
  min-height 48px on `lg`.
- `yellow`-style secondary highlights use `secondary` (white bg, navy text,
  yellow border) or `warning` (orange) for rewards.
- `success`: green bg, navy text. `danger`: red bg, white text.
- Sizes: `sm` 36px, `md` 44px, `lg` 52px, `xl` 56px.
- All: hover, active, disabled, visible focus, `loading` state. Full-width on
  mobile via `fullWidth`.

## 7. Components

- **Card** (`ui/Card.tsx`): white/cream surfaces; `.game-card` for panels.
- **Badge** (`ui/Badge.tsx`): light-surface variants with accessible text.
- **Progress / CircularProgress**: tracks on `background-tertiary`, green/blue
  fills, ARIA semantics.
- **Input / Textarea**: white, navy text, yellow border, clear focus ring.
- **Alert**: light tinted variants with icons + text (never color alone).
- **AppShell** (`layout/app-shell.tsx`): white desktop sidebar + white mobile
  bottom nav on yellow pages; blue active state.
- **BrandWordmark**: navy-chip "TEYO" + navy "Bible" + blue "Quest".
- **ComingSoon**: honest placeholder for deferred features (Leaderboard, Daily
  Challenge). Never fabricates player data.

## 8. Page background rules

Every page is yellow-backgrounded: landing, auth (centered white card),
dashboard, quiz (white question card on yellow), results, profile/settings,
achievements, leaderboard, history. Game screens use `.game-screen` (yellow).

## 9. Quiz interaction states (`.answer-card`)

| State | Style | Signal |
|---|---|---|
| Default | White bg, navy text, yellow border | — |
| Hover | Cream surface, stronger border, lift | — |
| Selected | Blue border + blue tint | `.selected` |
| Correct | Green border/tint | `.correct` + CheckCircle + "Correct!" |
| Incorrect | Red border/tint | `.incorrect` + XCircle + "Not Quite" |
| Disabled | Reduced opacity | `.disabled` |

Never rely on color alone — always pair with icon + label.

## 10. Gamification

- XP: orange/gold accents, sparkle/star icon, clear value.
- Levels: level badge + circular/horizontal progress.
- Streak: orange flame icon.
- Achievements: colorful badges, unlocked states from real DB data only.
- No paid boosts, loot boxes, urgency tactics, or monetized lives.

## 11. Accessibility

Semantic HTML, visible 3px focus rings, ARIA labels on icon-only controls,
`aria-current="page"`, wired form labels, navy-on-yellow/white contrast,
`prefers-reduced-motion` honored globally, no color-only communication,
readable at 360px.

## 12. Animation

Subtle only: hover transitions (150ms), press feedback, progress easing, small
fade/slide entrances. No animated backgrounds, particles, bouncing, or autoplay
audio. All animations collapse under `prefers-reduced-motion`.
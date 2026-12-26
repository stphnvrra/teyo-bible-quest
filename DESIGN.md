# TEYO Bible Quest design system

The interface takes its primary yellow from the TEYO logo. Warm cream backgrounds, golden actions and navy text establish the visual hierarchy. White cards keep long reading and gameplay content legible. Green and red remain reserved for feedback.

## Tokens

The source of truth is `src/app/globals.css`. The canvas uses `#FFF5D6`, primary actions use `#EAB72D`, and text uses `#17264A`. Use semantic tokens for new components. Fredoka supplies display headings and Nunito Sans supplies body text.

## Art and motion

The original golden trail and Scripture illustrations live in `public/assets/illustrations`. Use dark overlays behind text on illustrated heroes. The Jesus guide remains accessible across routes.

Decorative stars drift slowly. Loading states retain readable status text, and answer feedback and rewards animate briefly. Settings → Sound includes a Reduce motion control. System reduced-motion preferences are respected throughout.

## Accessibility

Keep controls keyboard accessible, preserve visible focus and provide text alongside status colors. See [the Golden Quest UX report](docs/GOLDEN-QUEST-UX.md) for research and verification.

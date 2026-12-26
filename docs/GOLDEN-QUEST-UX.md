# Golden Quest experience

The redesign uses the logo’s yellow as the primary brand color. Navy remains the text color, with warm cream surfaces and gold actions. Original landscape and Scripture illustrations are used in the landing, authentication, dashboard, daily, collection and game backgrounds. The Jesus guide remains available throughout.

## Research and decisions

- [Apple loading guidance](https://developer.apple.com/design/human-interface-guidelines/loading) recommends keeping people informed and using progress indicators for measurable work. Route skeletons show a themed loading message, while games retain real question progress.
- [Xbox accessibility guideline 112](https://docs.xbox.com/build/game-principles/accessibility/xag-deep-dives/xag-112-ui-navigation) emphasizes predictable navigation. Existing navigation and keyboard focus remain available.
- [Xbox accessibility guideline 117](https://learn.microsoft.com/en-in/gaming/accessibility/xbox-accessibility-guidelines/117) recommends control over distracting motion. Decorative stars can be disabled in Settings → Sound, and system reduced-motion preferences are respected.
- [MDN reduced motion](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@media/prefers-reduced-motion) and [Chrome motion guidance](https://github.com/GoogleChrome/modern-web-guidance/blob/main/skills/modern-web-guidance/guides/ui-behaviors/motion.md) support reduced motion and transform/opacity transitions. Stars and reward feedback use these properties.

## Local verification

Chromium captures covered all 11 routes at 390, 768 and 1440 pixels. All 33 captures rendered without document-level horizontal overflow. The guide, motion preference persistence and quiz feedback/navigation were checked with an isolated local fixture. Physical-device and full screen-reader testing remain valuable follow-up checks.

[Route screenshots](golden-quest/routes.webp) show the first viewport at each size, using isolated fixture data.

# Game UI refinement

The captures show the local application before and after the frontend refinement. They use disposable local test data, so the questions and XP values can differ between captures. No production database was changed.

## Screenshots

| State | Before | After |
| --- | --- | --- |
| Mobile quiz | [Before](before/mobile-quiz-fail.png) | [After](after/mobile-quiz-fail.png) |
| Mobile matching | [Before](before/mobile-matching-fail.png) | [After](after/mobile-matching-fail.png) |
| Mobile practice results | [Before](before/mobile-failed.png) | [After](after/mobile-failed.png) |
| Mobile passed results | [Before](before/mobile-passed.png) | [After](after/mobile-passed.png) |
| Mobile answer review | [Before](before/mobile-review-fail.png) | [After](after/mobile-review-fail.png) |
| Mobile expanded answer | [Before](before/mobile-expanded-fail.png) | [After](after/mobile-expanded-fail.png) |
| Tablet results | [Before](before/tablet-failed.png) | [After](after/tablet-failed.png) |
| Desktop results | [Before](before/desktop-failed.png) | [After](after/desktop-failed.png) |
| Desktop passed results | [Before](before/desktop-passed.png) | [After](after/desktop-passed.png) |

The folders also include passing and failing quiz and matching play, and review states at each captured size.

## Verification

- TypeScript and production build
- ESLint
- Vitest, including results review and gameplay exit behavior
- Browser checks at 320, 360, 390, 430, 768, 820, 1024, 1280, 1440 and 1920 pixels

The [viewport checks](after/viewport-checks.json) record header visibility, horizontal overflow and clipped controls. Results intentionally have no gameplay header.

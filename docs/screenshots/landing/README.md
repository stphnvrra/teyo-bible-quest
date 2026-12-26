# TEYO Bible Quest • Landing 2.0

## Baseline audit

The before folder records the public Vercel page in Chrome before edits. The 1440 and 1920 layouts break the headline across three uneven lines. At 320 pixels both actions wrap. The site has a clear village scene, but alternating empty ivory and brown sections lose the visual continuity of the game. The modes read like articles. A small path and plain podium blocks give little sense of progress. The live question lacks the playable demo balance already present in the local branch.

The dashboard, trivia, matching, daily, leaderboard and results captures and the current game components show stronger use of rounded type, compact gold emblems, illustrated environments, progress bars and raised actions. Adopt those patterns on the landing page only.

## Direction

Use the illuminated Bible as the opening focal point. Carry the landscape into a parchment mode selector, a quiz and an atlas with separate reading and image layers. Give the reward path and trophy stage their own settings. Use the existing yellow #FFD447, gold #D9A514, navy #17243A, ivory #FFF9E9, Fredoka and Nunito Sans. Keep reading areas quiet. Stack the hero below 700 px, simplify navigation on tablets, and constrain wide compositions. Use short opacity and transform sequences with static reduced-motion states.

## Implementation and sources

[Compare the before and after screenshots](index.html). These are static reduced-motion Chrome captures. The signed-in example uses an isolated test account. The baseline is the public release, so the comparison includes the previous unpublished local improvements.

The opening Bible, progression trail and podium courtyard reuse the repository’s golden-scripture.webp, golden-trail.webp and quest-world.webp in public/assets/illustrations. The three game illustrations, five Scripture scenes and closing pathway reuse the project’s generated WebP set documented in [landing-design.md](../../landing-design.md). The TEYO mark is the project logo. The atlas linework and laurel paths are original vectors. The step drawings, coin and shields come from the landing components. Lucide icons use the installed lucide-react package under its ISC license. No new external artwork was imported. Separate redistribution licenses for the pre-existing project illustrations were not supplied.

The hero displays an example for guests and the actual level and saved attempt for verified players. Daily completion is read from the signed-in player's existing records using the UTC challenge date. The account response remains private and uncached. The examples keep their progress in memory. No database write or XP award occurs in either demo. The leaderboard uses illustrative placements because the leaderboard requires sign-in.

CSS controls the scene transitions, path drawing, coin arrival, lock and rank emphasis. Intersection observers trigger reveals and track the active section. All five captions share one grid cell to reserve enough space without moving the controls. With scripting off, the page exposes the static streamed content and dashboard entry. Interactive play and session-aware actions require JavaScript.

## Verification

Chrome, Firefox and WebKit exercised 320, 360, 390, 430, 768, 820, 1024, 1280, 1440, 1920 and 2560 px layouts, guest actions, the quiz, gallery, keyboard menu and reduced motion. Chrome also covered matching, navigation, focus, XP animation and replay. Across five atlas scenes the gallery height stayed fixed at each tested width of 320, 390, 768 and 1440 px. The local auth fixture verified sign-in, returning from Dashboard, refresh, another tab, opening the saved attempt with HTTP 200, logout and session expiry. The separate redirect check intentionally targeted a locked level and the fixture rejected that game start. The saved-attempt check used the unlocked level.

Automated accessibility checks cover the landing container at 320 and 1440 px. Screen-reader feedback was checked through live regions. Device coverage is emulated. No physical-device or manual screen-reader session was performed. The local test double does not implement real PostgREST joins. The daily relationship was confirmed in Supabase and the completed display is unit tested. No live player account was changed.

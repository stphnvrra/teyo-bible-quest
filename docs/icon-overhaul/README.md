# TEYO Bible Quest icon inventory

The illustrated emblems are original project artwork, drawn as inline SVG in
`src/components/icons/game-icons.tsx`. They have a shared 64 × 64 viewBox,
transparent backgrounds and no external requests. The project owns the
original drawings. No third-party game artwork was copied.

| Icon | Registry name | Source / author | License | Changes |
| --- | --- | --- | --- | --- |
| Bible Trivia | bible-trivia | Original project artwork | Project-owned | None |
| Match Pairs | match-pairs | Original project artwork | Project-owned | None |
| Daily Challenge | daily-challenge | Original project artwork | Project-owned | None |
| Practice Mistakes | practice-mistakes | Original project artwork | Project-owned | None |
| Level | level, level-completed, level-locked | Original project artwork | Project-owned | State variants |
| Streak | streak | Original project artwork | Project-owned | None |
| Accuracy | accuracy | Original project artwork | Project-owned | None |
| XP | xp | Original project artwork | Project-owned | Reused in existing XP animation |
| Leaderboard | leaderboard | Original project artwork | Project-owned | None |
| Rank medals | medal-gold, medal-silver, medal-bronze | Original project artwork | Project-owned | Metal color variants |
| Scholar | scholar | Original project artwork | Project-owned | None |

All rows use `src/components/icons/game-icons.tsx`. Small Bible icons omit
fine page lines at 20 px and below. Achievement emblems reuse these drawings
according to the existing achievement name and icon metadata. Only earned
achievements are available on the current page.

## Utility icons

Existing navigation and form controls continue to use the installed
`lucide-react` package. Source and author are
[Lucide and contributors](https://github.com/lucide-icons/lucide).
The installed package includes the ISC license and the MIT notice for
Feather-derived icons. Both notices are preserved in
[LUCIDE-LICENSE.txt](LUCIDE-LICENSE.txt). No changes to the upstream utility
drawings were made.

## Research and selection

- [Game Icons open book by Lorc](https://game-icons.net/1x1/lorc/open-book.html)
  is CC BY 3.0. Its silhouette is suitable for a book, but the project needs
  a coordinated colored ribbon, calendar and lamp. The
  [site terms](https://game-icons.net/about.html) require author credit for
  CC BY assets. No Game Icons assets are included.
- [Phosphor](https://phosphoricons.com/) by Helena Zhang and Tobias Fried is
  MIT licensed. Its book-open-text, coin and trophy are useful utility
  candidates. The existing Lucide dependency already covers those controls.
- [Lucide](https://github.com/lucide-icons/lucide/blob/main/LICENSE) uses ISC
  with MIT notices for certain Feather-derived icons. It remains the utility
  family because it is already integrated.
- [Tabler](https://github.com/tabler/tabler-icons/blob/main/LICENSE) is MIT
  licensed. Its consistent outline family is suitable for controls, but
  adding a second utility dependency provides little benefit.
- [Kenney](https://kenney.nl/assets) was considered for game assets. No pack
  was selected or incorporated, and its individual license was not verified.

Original emblems were selected for the game objects so their silhouettes,
colors and lighting could be coordinated at the existing sizes.

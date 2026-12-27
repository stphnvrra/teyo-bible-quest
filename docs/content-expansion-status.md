# Bible content expansion checkpoint

The targets remain open. This checkpoint saves reviewed content and the tools
needed to continue. Counts cover new material, not the existing game bank.

| Metric | Bible Trivia | Match Pairs relationships |
| --- | ---: | ---: |
| Target | 10,000 | 10,000 |
| Generated, including archived rejections | 9,065 | 6,281 |
| Approved active records | 7,584 | 5,306 |
| Rejected and archived | 1,481 | 975 |
| Remaining to approval target | 2,416 | 4,694 |
| Ready for export | 7,584 | 4,896 |
| Approved awaiting a complete board | 0 | 410 |

The exporter prepares 8,400 database rows, including 816 six-pair boards.
No production import or deployment was performed.

## Coverage and review

The active records cover 66 books. Approved quiz types include 4,635 multiple
choice, 1,392 true/false and 1,557 fill-in-the-blank questions. Across both
formats the difficulty counts are 2,675 easy, 8,524 medium and 1,691 hard.
The existing game maps five levels onto these three difficulty values.

The manifest reports 81 exact wording duplicates removed and 842 rejections
whose reasons identify repeated or duplicate material. These reporting counts
cannot establish exhaustive semantic uniqueness. One reference correction and
441 source URL corrections are recorded. Earlier reference corrections were
not tracked separately. Unsupported citations were archived for revision.

The source index checks that cited passages exist. Independent reviewers also
check answers, explanations, distractors and overlapping learning tasks.
Automated similarity checks cannot establish factual accuracy or detect every
paraphrase. Review decisions and specific compared IDs are saved in the review
ledgers. New overlap leads can return an item to pending status.

## Verification

- TypeScript, 137 tests and the production build passed locally.
- ESLint completed with 38 warnings and no errors.
- A fresh isolated PostgreSQL cluster accepted the previous 7,823-row export in
  32 chunks. Dry run, insertion, retry, conflict rejection and preservation of
  a sentinel record passed. Rerun the full import test after new approvals.
- The sampling migration passed on an isolated 50,000-row fixture and gameplay
  checks passed. It has not been applied to production.
- The build uses webpack after the default local build stalled during
  compilation. Next.js reports its existing middleware deprecation warning.

## Continue from here

1. Read `content/bible-quest/manifest.json`,
   `content/bible-quest/quality-report.json` and the source README.
2. Assign separate batches of up to 250 records. Prioritize distinct learning
   objectives, balanced difficulty and clear matching relationships. Preserve
   existing IDs and archived decisions.
3. Have a different reviewer check the cited passage and all answer choices.
   Record decisions and specific overlap comparisons in a separate review
   ledger. Archive rejected records with reasons.
4. Run `node --import tsx scripts/content/build-progress.ts`, then
   `npm --silent run content:report > content/bible-quest/quality-report.json`.
   Resolve validation failures and review flags before exporting.
5. Follow `docs/content-pipeline.md` for dry runs and local import tests.
   Production imports, migrations and deployments require authorization.

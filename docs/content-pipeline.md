# Bible content pipeline

The files in `content/bible-quest/` are original learning items. The source index
is the public-domain World English Bible Protestant edition. See
`content/bible-quest/source/README.md` for provenance and reproduction steps.

## Batches and review

Place JSON arrays in `ot/`, `nt/`, `quiz/`, `pairs/` or `match-pairs/` below
`content/bible-quest/`. Each item has a stable `id`, `factId`, `kind` of `quiz`
or `pair`, `reference`, `sourceUrl`, `book`, `testament`, `category`,
`difficulty`, `explanation` and `reviewStatus`. The schema is defined in
`scripts/content/schema.ts`. Quiz items also have `type`, `question`,
`options` and a zero-based `correctIndex`. Pair items have `left` and `right`.

A writer's status alone never approves an item for import. An independent
reviewer checks the cited passage, the answer, distractors, explanation, and
possible duplicate facts, then records a decision in
`content/bible-quest/reviews-<reviewer>.json` as an array of objects with `id`, `reviewer`,
`status` and `reason`. Status is `approved`, `rejected` or `pending`. A
rejected writer status also prevents export. Keep approved batches immutable.
Add revisions as new records with new IDs and review them separately.

## Local checks

```sh
npm run content:validate
npm run --silent content:report > /tmp/teyo-content-report.json
npm run content:import -- --dry-run
npm --silent run content:import -- --sql --batch ot/ot-samuel-004.json > /tmp/teyo-dry-run.sql
```

These commands do not connect to a database. The report includes batch counts,
review status, distribution, and possible wording duplicates. The validator
checks reference existence against the offline WEB index and detects exact
IDs, repeated fact IDs within each format, duplicate wording and duplicate
options. The similarity check flags candidates against both new and existing local content
for human review and cannot prove semantic uniqueness or factual correctness.
A flagged item requires a reviewer to record `duplicateCheck: "distinct"` before
export. Use `"duplicate"` to exclude a repeated fact. Existing local question
text and matching relationships are also checked for exact repeats.
For a Scripture overlap lead, record the compared item IDs in the review's
`checkedAgainst` array and explain why the objectives differ. A generic
distinct decision cannot clear a new lead created by a later batch. Unresolved
leads keep the item out of exports.

## Export and import

SQL is emitted for one batch at a time. By default it executes inserts inside
a transaction ending with `ROLLBACK`. Review the SQL and run it against a
disposable development database to inspect the inserted and skipped counts.
The optional `--commit` flag emits a transaction ending in `COMMIT`. It does
not run the SQL or authorize a production change. Obtain authorization before
executing any production import.

```sh
npm --silent run content:import -- --sql --batch ot/ot-samuel-004.json --commit > /tmp/teyo-import.sql
```

Rows use deterministic UUIDs and `ON CONFLICT (id) DO NOTHING`. Existing rows
and player history are preserved. Repeating an import skips identical existing IDs. Changed content with an
existing ID or a relationship assigned to another row aborts the transaction
for review. Quiz items map directly to existing question rows. Approved pairs
are packed into groups of six distinct left and right sides within a batch,
testament and difficulty within each immutable batch. Mixed-category boards
use the topic “Bible relationships” and retain each item's category. Groups with pending or rejected items,
or fewer than six distinct sides, remain queued. Pair-level explanations,
references and source information are retained in the JSON payload. Export
groups are determined from the complete immutable batch so later approvals
cannot change existing group IDs.

Run the test suite with `npm test` and the production build with
`npm run build`. Import execution and production deployment require their own
authorization.

Run `npm run content:test-import` to exercise rollback, insertion, retry,
conflict rejection and preservation in a temporary local PostgreSQL cluster.
This requires PostgreSQL binaries on PATH or a `PG_BIN` directory containing
`initdb`, `pg_ctl` and `psql`. The cluster listens only on its private Unix
socket and is removed after the test.

Add `-- --full` to test every currently exportable row in chunks against the
same disposable cluster. This checks the complete dry run, import and retry
counts alongside preservation of the existing sentinel record.

Add `-- --sampling` to apply the question sampling migration in the disposable
cluster and test quiz, daily and mistake selection against a 50,000-row fixture.

Add `-- --gameplay` to create a separate disposable database, apply the game
migrations, run progression and resume SQL tests, and play exported samples
of each quiz format and a six-pair board. This uses a minimal local auth schema
and does not connect to Supabase.

```sh
npm run content:test-import -- --full
```

## Progress and review

After reviewers finish, run `node --import tsx scripts/content/build-progress.ts`
to consolidate the individual review ledgers and rebuild the manifest and fact
registry. Keep rejected records in `content/bible-quest/rejected/` with their
review reasons. They are excluded from imports. Resolve duplicate flags through
an independent review and set `duplicateCheck` to `distinct` only when the
learning tasks genuinely differ.

Record each new batch's assigned writer and planned count in
`content/bible-quest/batch-plans.json`. The manifest uses these values when
available. Historical batches without a recorded plan have an unknown expected
count. Their actual counts remain available in the manifest.

The WEB edition omits some traditionally numbered verses. A range may span
an omission, but its endpoints must exist in the indexed edition. The validator
checks reference existence, not the truth of a claim. Reviewers must read the
passage and inspect the answer and distractors.

The checked-in manifest records active and archived counts separately. Review
approval and readiness for a complete six-pair board can differ. Run the
generated SQL against a disposable development database first. The tooling
never connects to Supabase or deploys to Vercel.

The application stores three difficulty values. Trivia maps levels 1–2 to
easy, 3–4 to medium and 5 to hard. Matching retains its existing medium
preference for levels 1–3 and hard for levels 4–5, with a fallback to the
available bank. Keep the existing passing score and XP rules when adding content.

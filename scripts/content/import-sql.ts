import { createHash } from 'node:crypto';
import type { PairItem, QuizItem } from './schema';
import { effectiveReviewStatus, sideKey, type Validation } from './validation';

type Row = {
  id: string; type: string; testament: string; book: string; topic: string; difficulty: string;
  question_text: string; options: { id: string; text: string }[] | null; correct_option_id: string | null;
  match_pairs: object[] | null; fill_blank_options: string[] | null; correct_fill_blank_index: number | null;
  explanation: string; scripture_reference: string; translation: string; review_status: string; tags: string[];
};

// Fixed namespace and SHA-1 UUID version 5 keep IDs stable across machines and retries.
const namespace = Buffer.from('379c7243267e5cc6ad7a04ec29baf351', 'hex');
export function contentUuid(name: string): string {
  const bytes = createHash('sha1').update(namespace).update(name, 'utf8').digest().subarray(0, 16);
  bytes[6] = (bytes[6] & 15) | 0x50;
  bytes[8] = (bytes[8] & 63) | 0x80;
  const h = bytes.toString('hex');
  return h.slice(0, 8) + '-' + h.slice(8, 12) + '-' + h.slice(12, 16) + '-' + h.slice(16, 20) + '-' + h.slice(20);
}

function quizRow(q: QuizItem, reviewer: string): Row {
  const options = q.options.map((text, i) => ({ id: String.fromCharCode(97 + i), text }));
  const fill = q.type === 'fill_blank';
  return {
    id: contentUuid('quiz:' + q.id), type: q.type, testament: q.testament, book: q.book,
    topic: q.category, difficulty: q.difficulty, question_text: q.question,
    options: fill ? null : options, correct_option_id: fill ? null : options[q.correctIndex].id,
    match_pairs: null, fill_blank_options: fill ? q.options : null,
    correct_fill_blank_index: fill ? q.correctIndex : null,
    explanation: q.explanation, scripture_reference: q.reference, translation: 'WEB',
    review_status: 'approved',
    tags: ['content-id:' + q.id, 'fact-id:' + q.factId, 'source:' + q.sourceUrl, 'reviewer:' + reviewer],
  };
}

type PairWithReviewer = { item: PairItem; reviewer: string };
function pairRow(group: PairWithReviewer[]): Row {
  const first = group[0].item;
  const ids = group.map(p => p.item.id).sort();
  return {
    id: contentUuid('pairs:' + JSON.stringify(ids)), type: 'match_pairs', testament: first.testament,
    book: first.book, topic: group.every(p => p.item.category === first.category) ? first.category : 'Bible relationships', difficulty: first.difficulty,
    question_text: 'Match the biblical items with their corresponding answers.',
    options: null, correct_option_id: null,
    // Preserve provenance and feedback for every relationship in the JSON payload.
    match_pairs: group.map(({ item: p, reviewer }) => ({
      left: p.left, right: p.right, id: p.id, factId: p.factId, explanation: p.explanation,
      reference: p.reference, sourceUrl: p.sourceUrl, category: p.category, book: p.book, reviewer,
    })),
    fill_blank_options: null, correct_fill_blank_index: null, explanation: first.explanation,
    scripture_reference: first.reference, translation: 'WEB', review_status: 'approved',
    tags: ['content-pair-group', ...ids.map(id => 'content-id:' + id)],
  };
}

export function prepareRows(validation: Validation, onlyFile?: string) {
  if (validation.errors.length) throw new Error('Resolve validation errors before exporting');
  const rows: { file: string; row: Row; itemCount: number }[] = [];
  const groups = new Map<string, PairWithReviewer[]>();
  let awaitingGroup = 0;
  const flagged = new Set(validation.possibleDuplicates.map(d => d.id));
  const eligible = (item: PairItem | QuizItem) => effectiveReviewStatus(item, validation, flagged) === 'approved';
  for (const { file, item } of validation.entries) {
    const review = validation.reviews.get(item.id);
    if (item.kind === 'quiz') {
      if (eligible(item) && review && (!onlyFile || file === onlyFile))
        rows.push({ file, row: quizRow(item, review.reviewer), itemCount: 1 });
      continue;
    }
    // Group all records, including pending ones, so later reviews cannot change
    // the IDs of groups already imported from this immutable batch.
    const key = JSON.stringify([file, item.testament, item.difficulty]);
    const group = groups.get(key) ?? [];
    group.push({ item, reviewer: eligible(item) && review ? review.reviewer : '' });
    groups.set(key, group);
  }
  for (const [key, candidates] of groups) {
    const file = JSON.parse(key)[0] as string;
    if (onlyFile && file !== onlyFile) continue;
    const remaining = [...candidates].sort((a, b) => a.item.id.localeCompare(b.item.id));
    while (remaining.length) {
      const group: PairWithReviewer[] = [];
      const left = new Set<string>(), right = new Set<string>();
      for (let i = 0; i < remaining.length && group.length < 6;) {
        const p = remaining[i].item;
        if (left.has(sideKey(p.left)) || right.has(sideKey(p.right)) || right.has(sideKey(p.left)) || left.has(sideKey(p.right))) { i++; continue; }
        left.add(sideKey(p.left)); right.add(sideKey(p.right));
        group.push(remaining.splice(i, 1)[0]);
      }
      // A board needs six distinct sides and all six independent approvals.
      if (group.length < 6 || group.some(p => !p.reviewer)) {
        awaitingGroup += group.filter(p => p.reviewer).length;
        if (group.length < 6) break;
        continue;
      }
      rows.push({ file, row: pairRow(group), itemCount: group.length });
    }
  }
  return { rows, awaitingGroup };
}

export function renderSql(rows: Row[], commit = false): string {
  const json = JSON.stringify(rows);
  let delimiter = '$teyo_content$';
  while (json.includes(delimiter)) delimiter = '$' + delimiter.slice(1, -1) + '_x$';
  let guard = '$teyo_guard$';
  while (json.includes(guard)) guard = '$' + guard.slice(1, -1) + '_x$';
  const source = `jsonb_to_recordset(${delimiter}${json}${delimiter}::jsonb)`;
  const columns = `id uuid,type text,testament text,book text,topic text,difficulty text,question_text text,
    options jsonb,correct_option_id text,match_pairs jsonb,fill_blank_options jsonb,correct_fill_blank_index integer,
    explanation text,scripture_reference text,translation text,review_status text,tags text[]`;
  return `-- Generated content import. Existing IDs are preserved and never overwritten.
-- ${commit ? 'COMMIT mode: run only against an explicitly authorized database.' : 'Dry run: changes are rolled back.'}
BEGIN;
-- Serialize imports using this tool and reject changed IDs or regrouped relationships.
SELECT pg_advisory_xact_lock(174382910, 2071);
DO ${guard}
BEGIN
  IF EXISTS (
    SELECT 1 FROM ${source} AS i(${columns})
    JOIN public.questions q ON q.id = i.id
    WHERE ROW(q.type,q.testament,q.book,q.topic,q.difficulty,q.question_text,q.options,q.correct_option_id,
      q.match_pairs,q.fill_blank_options,q.correct_fill_blank_index,q.explanation,q.scripture_reference,
      q.translation,q.review_status,q.tags)
      IS DISTINCT FROM ROW(i.type,i.testament,i.book,i.topic,i.difficulty,i.question_text,i.options,i.correct_option_id,
      i.match_pairs,i.fill_blank_options,i.correct_fill_blank_index,i.explanation,i.scripture_reference,
      i.translation,i.review_status,i.tags)
  ) THEN
    RAISE EXCEPTION 'An existing content ID has changed. Review the conflict before importing.';
  END IF;
  IF EXISTS (
    SELECT 1 FROM ${source} AS i(${columns})
    CROSS JOIN LATERAL unnest(i.tags) AS tag(value)
    JOIN public.questions q ON tag.value = ANY(q.tags) AND q.id <> i.id
    WHERE tag.value LIKE 'content-id:%'
  ) THEN
    RAISE EXCEPTION 'A content item already belongs to a different row. Check batch grouping.';
  END IF;
END
${guard};
WITH inserted AS (
  INSERT INTO public.questions(id,type,testament,book,topic,difficulty,question_text,options,correct_option_id,
    match_pairs,fill_blank_options,correct_fill_blank_index,explanation,scripture_reference,translation,review_status,tags)
  SELECT id,type,testament,book,topic,difficulty,question_text,options,correct_option_id,
    match_pairs,fill_blank_options,correct_fill_blank_index,explanation,scripture_reference,translation,review_status,tags
  FROM ${source} AS x(${columns})
  ON CONFLICT (id) DO NOTHING
  RETURNING id
)
SELECT count(*) AS inserted, ${rows.length} - count(*) AS skipped FROM inserted;
${commit ? 'COMMIT' : 'ROLLBACK'};
`;
}

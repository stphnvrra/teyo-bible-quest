// Generate a reviewable SQL file on stdout. This script never connects to a database.
// Example: npx tsx scripts/export-question-seed.ts > /tmp/question-bank.sql
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { z } from 'zod';

const option = z.object({ id: z.string().min(1), text: z.string().min(1).max(500) });
const pair = z.object({ left: z.string().min(1).max(200), right: z.string().min(1).max(200) });
const question = z.object({
  id: z.string().uuid(), type: z.enum(['multiple_choice', 'true_false', 'match_pairs', 'fill_blank']),
  testament: z.enum(['old', 'new']), book: z.string().min(1).max(100), topic: z.string().min(1).max(100),
  difficulty: z.enum(['easy', 'medium', 'hard']), question: z.string().min(10).max(1000),
  options: z.array(option).min(2).max(6).optional(), correctOptionId: z.string().optional(),
  matchPairs: z.array(pair).min(3).max(10).optional(), fillBlankOptions: z.array(z.string().min(1)).min(2).max(6).optional(),
  correctFillBlankIndex: z.number().int().min(0).optional(), explanation: z.string().min(20).max(2000),
  scriptureReference: z.string().min(3).max(100), translation: z.string().max(50).optional(),
  reviewStatus: z.enum(['draft', 'pending', 'approved', 'rejected']), tags: z.array(z.string().max(50)).max(10).default([]),
}).superRefine((q, ctx) => {
  const fail = (message: string) => ctx.addIssue({ code: 'custom', message });
  if (q.type === 'multiple_choice' || q.type === 'true_false') {
    if (!q.options?.some(o => o.id === q.correctOptionId)) fail('Missing correct option');
    if (new Set(q.options?.map(o => o.id)).size !== q.options?.length) fail('Duplicate option IDs');
  }
  if (q.type === 'match_pairs' && !q.matchPairs?.length) fail('Missing pairs');
  if (q.type === 'fill_blank' && (q.correctFillBlankIndex === undefined || q.correctFillBlankIndex >= (q.fillBlankOptions?.length ?? 0))) fail('Invalid fill index');
});

const dir = join(process.cwd(), 'data', 'questions');
const ids = new Set<string>();
const rows: Record<string, unknown>[] = [];
for (const file of readdirSync(dir).filter(f => f.endsWith('.json')).sort()) {
  const input: unknown = JSON.parse(readFileSync(join(dir, file), 'utf8'));
  if (!Array.isArray(input)) throw new Error(file + ': expected an array');
  for (const item of input) {
    const q = question.parse(item);
    if (ids.has(q.id)) throw new Error(file + ': duplicate ID ' + q.id);
    ids.add(q.id);
    if (q.reviewStatus !== 'approved') continue;
    rows.push({
      id: q.id, type: q.type, testament: q.testament, book: q.book, topic: q.topic, difficulty: q.difficulty,
      question_text: q.question, options: q.options ?? null, correct_option_id: q.correctOptionId ?? null,
      match_pairs: q.matchPairs ?? null, fill_blank_options: q.fillBlankOptions ?? null,
      correct_fill_blank_index: q.correctFillBlankIndex ?? null, explanation: q.explanation,
      scripture_reference: q.scriptureReference, translation: q.translation ?? null,
      review_status: q.reviewStatus, tags: q.tags,
    });
  }
}
if (!rows.length) throw new Error('No approved questions to export');
const json = JSON.stringify(rows);
let delimiter = '$question_bank$';
while (json.includes(delimiter)) delimiter = '$' + delimiter.slice(1, -1) + '_x$';
process.stdout.write(`-- Review this file before applying it to a disposable database.
-- Existing question IDs are preserved. Conflicting rows are never overwritten.
BEGIN;
INSERT INTO public.questions(id,type,testament,book,topic,difficulty,question_text,options,correct_option_id,
  match_pairs,fill_blank_options,correct_fill_blank_index,explanation,scripture_reference,translation,review_status,tags)
SELECT id,type,testament,book,topic,difficulty,question_text,options,correct_option_id,
  match_pairs,fill_blank_options,correct_fill_blank_index,explanation,scripture_reference,translation,review_status,tags
FROM jsonb_to_recordset(${delimiter}${json}${delimiter}::jsonb) AS x(
  id uuid,type text,testament text,book text,topic text,difficulty text,question_text text,options jsonb,
  correct_option_id text,match_pairs jsonb,fill_blank_options jsonb,correct_fill_blank_index integer,
  explanation text,scripture_reference text,translation text,review_status text,tags text[])
ON CONFLICT (id) DO NOTHING;
COMMIT;
`);

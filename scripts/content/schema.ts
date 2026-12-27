import { z } from 'zod';

const text = z.string().trim().min(1);
const normalize = (value: string) => value.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
export { normalize };

const common = {
  id: text.max(160),
  factId: text.max(160),
  reference: text.max(100),
  sourceUrl: z.string().url().refine(value => {
    try {
      const url = new URL(value);
      return url.protocol === 'https:' && ['worldenglish.bible', 'www.worldenglish.bible', 'ebible.org', 'www.ebible.org'].includes(url.hostname);
    } catch { return false; }
  }, 'Use an HTTPS World English Bible source'),
  book: text.max(100),
  testament: z.enum(['old', 'new']),
  category: text.max(100),
  difficulty: z.enum(['easy', 'medium', 'hard']),
  reviewStatus: z.enum(['pending', 'approved', 'rejected']),
  explanation: text.min(20).max(2000),
};

const quiz = z.object({
  ...common, kind: z.literal('quiz'),
  type: z.enum(['multiple_choice', 'true_false', 'fill_blank']),
  question: text.min(10).max(1000),
  options: z.array(text.max(500)).min(2).max(6),
  correctIndex: z.number().int().min(0),
}).superRefine((q, ctx) => {
  const fail = (message: string) => ctx.addIssue({ code: 'custom', message });
  if (q.correctIndex >= q.options.length) fail('Correct index is outside options');
  if (new Set(q.options.map(normalize)).size !== q.options.length) fail('Duplicate options');
  if (q.type === 'true_false' && (q.options.length !== 2 || q.options.map(normalize).join('|') !== 'true|false')) fail('True/false options must be True, False');
  if (q.type === 'true_false') {
    const statement = q.question.replace(/^true or false\?\s*/i, '');
    if (/\?|_{2,}|\[blank\]|^(?:who|what|where|why|how|which)\b/i.test(statement))
      fail('True/false questions must contain a statement');
  }
  if (q.type === 'fill_blank' && !/_ {0,1}_|_{2,}|\[blank\]/i.test(q.question)) fail('Fill-in question must contain a blank');
  if (/\bstudy\s*#\s*\d+|\bbatch\s*#?\s*\d+/i.test(q.question)) fail('Internal metadata in question');
});

const pair = z.object({
  ...common, kind: z.literal('pair'), left: text.max(200), right: text.max(200),
}).superRefine((p, ctx) => {
  if (normalize(p.left) === normalize(p.right)) ctx.addIssue({ code: 'custom', message: 'Pair sides must differ' });
});

export const itemSchema = z.union([quiz, pair]);
export type ContentItem = z.infer<typeof itemSchema>;
export type QuizItem = Extract<ContentItem, { kind: 'quiz' }>;
export type PairItem = Extract<ContentItem, { kind: 'pair' }>;

export const reviewSchema = z.object({
  id: text, reviewer: text, status: z.enum(['approved', 'rejected', 'pending']), reason: text.min(8),
  duplicateCheck: z.enum(['distinct', 'duplicate']).optional(),
  checkedAgainst: z.array(text).optional(),
});
export type Review = z.infer<typeof reviewSchema>;

import { z } from 'zod';

const label = (value: string) => value.normalize('NFKC').trim().replace(/\s+/g, ' ').toLowerCase();
const unique = (values: string[]) => new Set(values.map(label)).size === values.length;

export const createQuestionSchema = z.object({
  type: z.enum(['multiple_choice', 'true_false', 'match_pairs', 'fill_blank']),
  testament: z.enum(['old', 'new']),
  book: z.string().min(1).max(100),
  topic: z.string().min(1).max(100),
  difficulty: z.enum(['easy', 'medium', 'hard']),
  question: z.string().min(10).max(1000),
  options: z.array(z.object({
    id: z.string().trim().min(1),
    text: z.string().trim().min(1).max(500),
  })).min(2).max(6).optional(),
  correctOptionId: z.string().trim().optional(),
  matchPairs: z.array(z.object({
    left: z.string().trim().min(1).max(200),
    right: z.string().trim().min(1).max(200),
  })).min(3).max(10).optional(),
  fillBlankOptions: z.array(z.string().trim().min(1).max(500)).min(2).max(6).optional(),
  correctFillBlankIndex: z.number().int().min(0).optional(),
  explanation: z.string().min(20).max(2000),
  scriptureReference: z.string().min(3).max(100),
  translation: z.string().max(50).optional(),
  reviewStatus: z.enum(['draft', 'pending', 'approved', 'rejected']).default('pending'),
  tags: z.array(z.string().max(50)).max(10).default([]),
}).superRefine((q, ctx) => {
  const issue = (path: string, message: string) => ctx.addIssue({ code: 'custom', path: [path], message });
  if (q.type === 'multiple_choice' || q.type === 'true_false') {
    if (!q.options || !q.options.some(o => o.id === q.correctOptionId)) {
      issue('correctOptionId', 'Select an existing option as the correct answer.');
    }
    if (q.options && (!unique(q.options.map(o => o.id)) || !unique(q.options.map(o => o.text)))) {
      issue('options', 'Option IDs and labels must be unique.');
    }
    if (q.type === 'true_false' && q.options?.length !== 2) issue('options', 'True or false requires exactly two options.');
  } else if (q.type === 'match_pairs') {
    if (!q.matchPairs) {
      issue('matchPairs', 'At least three pairs are required.');
    } else {
      const labels = q.matchPairs.flatMap(pair => [pair.left, pair.right]);
      if (!unique(labels)) issue('matchPairs', 'Matching labels must be unique across the board.');
    }
  } else if (q.type === 'fill_blank') {
    if (!q.fillBlankOptions || q.correctFillBlankIndex === undefined || q.correctFillBlankIndex >= q.fillBlankOptions.length) {
      issue('correctFillBlankIndex', 'Select an index within the fill blank options.');
    }
    if (q.fillBlankOptions && !unique(q.fillBlankOptions)) issue('fillBlankOptions', 'Option labels must be unique.');
  }
});

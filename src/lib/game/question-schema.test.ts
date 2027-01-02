import { describe, expect, it } from 'vitest';
import { createQuestionSchema } from './question-schema';

const base = {
  testament: 'old', book: 'Genesis', topic: 'creation', difficulty: 'easy',
  question: 'Who was the first man?', explanation: 'Genesis describes the creation of the first man.',
  scriptureReference: 'Genesis 2:7',
};
const choice = { ...base, type: 'multiple_choice', options: [{ id: 'a', text: 'Adam' }, { id: 'b', text: 'Noah' }], correctOptionId: 'a' };
const fill = { ...base, type: 'fill_blank', fillBlankOptions: ['Adam', 'Noah'], correctFillBlankIndex: 0 };
const matching = { ...base, type: 'match_pairs', matchPairs: [
  { left: 'Adam', right: 'Eve' }, { left: 'Noah', right: 'Ark' }, { left: 'Moses', right: 'Exodus' },
] };

describe('question creation validation', () => {
  it('accepts valid question types', () => {
    for (const q of [choice, { ...choice, type: 'true_false' }, fill, matching]) {
      expect(createQuestionSchema.safeParse(q).success).toBe(true);
    }
  });

  it('rejects missing answers and duplicate option identifiers or labels', () => {
    expect(createQuestionSchema.safeParse({ ...choice, correctOptionId: 'missing' }).success).toBe(false);
    expect(createQuestionSchema.safeParse({ ...choice, options: [{ id: 'a', text: 'Adam' }, { id: 'a', text: 'Noah' }] }).success).toBe(false);
    expect(createQuestionSchema.safeParse({ ...choice, options: [{ id: 'a', text: ' Adam ' }, { id: 'b', text: 'ADAM' }] }).success).toBe(false);
    expect(createQuestionSchema.safeParse({ ...choice, type: 'true_false', options: [...choice.options, { id: 'c', text: 'Eve' }] }).success).toBe(false);
  });

  it('rejects out of range fill indices and duplicate labels', () => {
    expect(createQuestionSchema.safeParse({ ...fill, correctFillBlankIndex: 2 }).success).toBe(false);
    expect(createQuestionSchema.safeParse({ ...fill, correctFillBlankIndex: -1 }).success).toBe(false);
    expect(createQuestionSchema.safeParse({ ...fill, fillBlankOptions: ['Adam', ' adam '] }).success).toBe(false);
  });

  it('rejects ambiguous matching labels, including across columns', () => {
    expect(createQuestionSchema.safeParse({ ...matching, matchPairs: [
      { left: 'Adam', right: 'Eve' }, { left: ' Noah ', right: 'Ark' }, { left: 'NOAH', right: 'Exodus' },
    ] }).success).toBe(false);
    expect(createQuestionSchema.safeParse({ ...matching, matchPairs: [
      { left: 'Adam', right: 'Eve' }, { left: 'Noah', right: 'Ark' }, { left: 'Moses', right: 'adam' },
    ] }).success).toBe(false);
  });
});

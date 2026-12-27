import { describe, expect, it } from 'vitest';
import { effectiveReviewStatus, validateContent } from '../../scripts/content/validation';
import { contentUuid, prepareRows, renderSql } from '../../scripts/content/import-sql';
import { itemSchema } from '../../scripts/content/schema';
import { hasReference } from '../../scripts/content/scripture';

const common = {
  reference: 'Genesis 1:1', sourceUrl: 'https://www.ebible.org/engwebp/GEN01.htm',
  book: 'Genesis', testament: 'old', category: 'Creation', difficulty: 'easy',
  reviewStatus: 'pending', explanation: 'Genesis opens with an account of God creating the heavens and the earth.',
};
const quiz = {
  ...common, kind: 'quiz', id: 'quiz-1', factId: 'fact-1', type: 'multiple_choice',
  question: 'What did God create in the beginning?', options: ['Heavens and earth', 'An ark', 'A temple', 'A city'], correctIndex: 0,
};
const review = (id: string, status = 'approved') => ({ id, reviewer: 'independent-reviewer', status, reason: 'Checked against the cited passage.' });
const pairs = Array.from({ length: 6 }, (_, i) => ({
  ...common, kind: 'pair', id: 'pair-' + i, factId: 'pair-fact-' + i, left: 'Left ' + i, right: 'Right ' + i,
}));

describe('Bible content pipeline', () => {
  it('checks references against the offline public-domain source', () => {
    expect(hasReference('Genesis 1:1-3')).toBe(true);
    expect(hasReference('Genesis 999:1')).toBe(false);
  });

  it('rejects invalid indexes, duplicate options, and invalid source URLs', () => {
    expect(itemSchema.safeParse({ ...quiz, correctIndex: 9 }).success).toBe(false);
    expect(itemSchema.safeParse({ ...quiz, options: ['Earth', 'earth'] }).success).toBe(false);
    expect(itemSchema.safeParse({ ...quiz, sourceUrl: 'not a URL' }).success).toBe(false);
  });

  it('requires a statement for true/false items', () => {
    const binary = { ...quiz, type: 'true_false', options: ['True', 'False'] };
    expect(itemSchema.safeParse({ ...binary, question: 'True or false? God created the earth.' }).success).toBe(true);
    expect(itemSchema.safeParse({ ...binary, question: 'Who created the earth?' }).success).toBe(false);
    expect(itemSchema.safeParse({ ...binary, question: 'God created the ____.' }).success).toBe(false);
  });

  it('detects duplicate IDs, facts, wording and missing passages', () => {
    const result = validateContent([{ file: 'ot/test.json', records: [quiz, { ...quiz }, { ...quiz, id: 'quiz-2', reference: 'Genesis 999:1' }] }], []);
    expect(result.errors.map(e => e.message)).toEqual(expect.arrayContaining([
      'Duplicate ID', 'Repeated fact in same format: quiz-1', 'Duplicate content: quiz-1',
      'Scripture reference not found in WEB',
    ]));
    expect(() => prepareRows(result)).toThrow();
  });

  it('checks the declared book, testament and linked source chapter', () => {
    const mismatched = { ...quiz, book: 'Exodus', testament: 'new',
      sourceUrl: 'https://www.ebible.org/engwebp/EXO02.htm' };
    const result = validateContent([{ file: 'ot/test.json', records: [mismatched] }], []);
    expect(result.errors.map(e => e.message)).toEqual(expect.arrayContaining([
      'Book does not match Scripture reference', 'Testament does not match book',
      'Source chapter does not match Scripture reference',
    ]));
    const missingChapter = validateContent([{ file: 'ot/test.json', records: [
      { ...quiz, sourceUrl: 'https://www.ebible.org/engwebp/GEN.htm' },
    ] }], []);
    expect(missingChapter.errors.map(e => e.message)).toContain('Source chapter does not match Scripture reference');
    const homepage = validateContent([{ file: 'ot/test.json', records: [
      { ...quiz, sourceUrl: 'https://worldenglish.bible/' },
    ] }], []);
    expect(homepage.errors.map(e => e.message)).toContain('Source chapter does not match Scripture reference');
  });

  it('requires a separate approval before generating import rows', () => {
    const pending = validateContent([{ file: 'ot/test.json', records: [quiz] }], []);
    expect(prepareRows(pending).rows).toHaveLength(0);
    const approved = validateContent([{ file: 'ot/test.json', records: [quiz] }], [review('quiz-1')]);
    const { rows } = prepareRows(approved);
    expect(rows).toHaveLength(1);
    expect(rows[0].row.correct_option_id).toBe('a');
    expect(rows[0].row.id).toBe(contentUuid('quiz:quiz-1'));
    expect(renderSql(rows.map(r => r.row))).toContain('ROLLBACK;');
    expect(renderSql(rows.map(r => r.row), true)).toContain('COMMIT;');
    expect(renderSql(rows.map(r => r.row))).toContain('ON CONFLICT (id) DO NOTHING');
  });

  it('reports the same review state used for export', () => {
    const batch = [{ file: 'ot/test.json', records: [quiz] }];
    const flagged = new Set([quiz.id]);
    const unconfirmed = validateContent(batch, [review(quiz.id)]);
    expect(effectiveReviewStatus(unconfirmed.entries[0].item, unconfirmed, flagged)).toBe('pending');
    const duplicate = validateContent(batch, [{ ...review(quiz.id), duplicateCheck: 'duplicate' }]);
    expect(effectiveReviewStatus(duplicate.entries[0].item, duplicate, flagged)).toBe('rejected');
    const writerRejected = validateContent([{ ...batch[0], records: [{ ...quiz, reviewStatus: 'rejected' }] }], [review(quiz.id)]);
    expect(effectiveReviewStatus(writerRejected.entries[0].item, writerRejected, new Set())).toBe('rejected');
    expect(prepareRows(writerRejected).rows).toHaveLength(0);
  });

  it('holds an overlapping Scripture answer until the semantic lead is reviewed', () => {
    const legacy = [{ id: 'legacy-1', reference: 'Genesis 1:1', prompt: 'What was created first?',
      answer: 'Heavens and earth', kind: 'quiz' as const, legacy: true }];
    const result = validateContent([{ file: 'ot/test.json', records: [quiz] }], [review(quiz.id)], [], [], legacy);
    expect(result.possibleDuplicates).toEqual(expect.arrayContaining([
      expect.objectContaining({ id: quiz.id, message: expect.stringContaining('legacy-1') }),
    ]));
    expect(prepareRows(result).rows).toHaveLength(0);
    const cleared = validateContent([{ file: 'ot/test.json', records: [quiz] }],
      [{ ...review(quiz.id), duplicateCheck: 'distinct' }], [], [], legacy);
    expect(prepareRows(cleared).rows).toHaveLength(0);
    const specificallyCleared = validateContent([{ file: 'ot/test.json', records: [quiz] }],
      [{ ...review(quiz.id), duplicateCheck: 'distinct', checkedAgainst: ['legacy-1'] }], [], [], legacy);
    expect(prepareRows(specificallyCleared).rows).toHaveLength(1);
  });

  it('holds incomplete pair boards and retains per-pair feedback and IDs', () => {
    const batch = [{ file: 'ot/test.json', records: pairs }];
    const reviews = pairs.map(p => review(p.id));
    const partial = prepareRows(validateContent(batch, reviews.slice(0, 5)));
    expect(partial.rows).toHaveLength(0);
    expect(partial.awaitingGroup).toBe(5);
    const complete = prepareRows(validateContent(batch, reviews));
    expect(complete.rows).toHaveLength(1);
    expect(complete.rows[0].itemCount).toBe(6);
    expect(complete.rows[0].row.match_pairs).toHaveLength(6);
    expect(complete.rows[0].row.match_pairs?.[0]).toMatchObject({ id: 'pair-0', reference: 'Genesis 1:1' });
    expect(prepareRows(validateContent(batch, [...reviews].reverse())).rows[0].row.id).toBe(complete.rows[0].row.id);
  });

  it('checks legacy pairs in either direction and flags similar wording', () => {
    const duplicate = validateContent([{ file: 'ot/test.json', records: [pairs[0]] }], [],
      [], [{ left: pairs[0].right, right: pairs[0].left }]);
    expect(duplicate.errors.map(e => e.message)).toContain('Pair duplicates existing bank');
    const q = { ...quiz, question: 'Which prophet warned King Ahab about the coming drought?' };
    const result = validateContent([{ file: 'ot/test.json', records: [q] }], [review(q.id)],
      ['Which prophet warned King Ahab about the drought?']);
    expect(result.possibleDuplicates.length).toBeGreaterThan(0);
    expect(prepareRows(result).rows).toHaveLength(0);
    const cleared = validateContent([{ file: 'ot/test.json', records: [q] }],
      [{ ...review(q.id), duplicateCheck: 'distinct' }], ['Which prophet warned King Ahab about the drought?']);
    expect(prepareRows(cleared).rows).toHaveLength(1);
    const rejected = validateContent([{ file: 'ot/test.json', records: [q] }],
      [{ ...review(q.id), duplicateCheck: 'duplicate' }]);
    expect(prepareRows(rejected).rows).toHaveLength(0);
  });

  it('does not put a side of one pair on the opposite side of another', () => {
    const conflicting = pairs.map((p, i) => i === 1 ? { ...p, right: 'The Left 0' } : p);
    const result = validateContent([{ file: 'ot/test.json', records: conflicting }], conflicting.map(p => review(p.id)));
    expect(prepareRows(result).rows).toHaveLength(0);
  });

  it('escapes SQL dollar delimiters in user content', () => {
    const input = { ...quiz, explanation: 'A literal $teyo_content$ appears in this explanatory text.' };
    const result = validateContent([{ file: 'ot/test.json', records: [input] }], [review('quiz-1')]);
    const sql = renderSql(prepareRows(result).rows.map(r => r.row));
    expect(sql).toContain('$teyo_content_x$');
  });
});

import { describe, expect, it } from 'vitest';
import { serializeAttempt } from './serialize-attempt';

describe('private attempt serialization', () => {
  it('preserves the stored level and rejects rounds without a valid level', () => {
    const round = { kind: 'quiz', sessionId: 's', mode: 'quiz', level: 3, totalXp: 0,
      payload: [], progress: {}, selections: {}, boardOrder: null };
    expect(serializeAttempt(round).level).toBe(3);
    for (const level of [null, undefined, 0, -1, 1.5]) {
      expect(() => serializeAttempt({ ...round, level })).toThrow('INVALID_LEVEL');
    }
  });
  it('restores recorded answers without exposing unanswered keys or replaying XP', () => {
    const result = serializeAttempt({
      kind: 'quiz', sessionId: 's', mode: 'quiz', level: 1, totalXp: 120,
      payload: [{ id: 'q1', type: 'multiple_choice', question_text: 'Question',
        options: [{ id: 'a', text: 'A', correct: true }], correct_option_id: 'a', explanation: 'Private' },
      { id: 'q2', type: 'true_false', question_text: 'Next', correct_option_id: 'b', options: [] }],
      progress: { q1: { isCorrect: true, correctAnswerId: 'a', explanation: 'Recorded', xpEarned: 10,
        scriptureReference: 'Genesis 1', internalAnswerKey: 'secret' } },
      selections: { q1: 'a' }, boardOrder: null,
    });
    expect(result).toMatchObject({ totalXp: 120, savedAnswers: { q1: { selected: 'a', feedback: { xpEarned: 0, totalXp: 120 } } } });
    expect(JSON.stringify(result)).not.toContain('correct_option_id');
    expect(JSON.stringify(result)).not.toContain('Private');
    expect(JSON.stringify(result)).not.toContain('"correct":true');
    expect(JSON.stringify(result)).not.toContain('secret');
    expect(JSON.stringify(result)).not.toContain('internalAnswerKey');
  });
  it('does not manufacture an answer when the selection was not recorded', () => {
    const result = serializeAttempt({
      kind: 'quiz', sessionId: 's', mode: 'quiz', level: 1, totalXp: 20,
      payload: [{ id: 'q1', type: 'true_false', question_text: 'Question' }],
      progress: { q1: { isCorrect: true, correctAnswerId: 'a' } },
      selections: {}, boardOrder: null,
    });
    expect(result).toMatchObject({ savedAnswers: {} });
  });
  it('keeps the saved matching order and only reveals confirmed matches', () => {
    const result = serializeAttempt({ kind: 'matching', sessionId: 's', mode: 'matching', level: 1, totalXp: 10, heartsRemaining: 3,
      payload: [{ leftId: 'l1', rightId: 'r1', left: 'A', right: 'B' }, { leftId: 'l2', rightId: 'r2', left: 'C', right: 'D' }],
      boardOrder: ['r2', 'r1'], progress: { l1: 'r1' }, selections: {} });
    expect(result).toMatchObject({ heartsRemaining: 3, rightItems: [{ id: 'r2', text: 'D' }, { id: 'r1', text: 'B' }], matches: { l1: 'r1' } });
    expect(result).not.toHaveProperty('matches.l2');
  });
});

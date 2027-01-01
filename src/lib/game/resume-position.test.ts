import { describe, expect, it } from 'vitest';
import { resumeQuizIndex } from './resume-position';

const questions = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];

describe('quiz resume position', () => {
  it('opens the first question when nothing has been answered', () => {
    expect(resumeQuizIndex(questions, {})).toBe(0);
  });
  it('opens the next unanswered question after advancing', () => {
    expect(resumeQuizIndex(questions, { a: {}, b: {} })).toBe(2);
  });
  it('restores pending feedback in the same tab', () => {
    expect(resumeQuizIndex(questions, { a: {}, b: {} }, 'b')).toBe(1);
  });
  it('opens the last explanation when all answers were saved', () => {
    expect(resumeQuizIndex(questions, { a: {}, b: {}, c: {} })).toBe(2);
  });
  it('does not skip an unanswered question if saved answers have a gap', () => {
    expect(resumeQuizIndex(questions, { b: {} }, 'b')).toBe(0);
  });
});

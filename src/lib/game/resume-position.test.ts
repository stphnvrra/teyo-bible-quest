import { describe, expect, it } from 'vitest';
import { resumeQuizIndex } from './resume-position';

const questions = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];

describe('quiz resume position', () => {
  it('opens the first question when nothing has been answered', () => {
    expect(resumeQuizIndex(questions, {})).toBe(0);
  });
  it('shows the last saved explanation before the next unanswered question', () => {
    expect(resumeQuizIndex(questions, { a: {}, b: {} })).toBe(1);
  });
  it('opens the last explanation when all answers were saved', () => {
    expect(resumeQuizIndex(questions, { a: {}, b: {}, c: {} })).toBe(2);
  });
  it('does not skip an unanswered question if the saved answers have a gap', () => {
    expect(resumeQuizIndex(questions, { b: {} })).toBe(0);
  });
});

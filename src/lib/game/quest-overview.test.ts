import { describe, expect, it } from 'vitest';
import { attemptHref, attemptLabel, homeAction, levelItemCount, modeAction, type QuestOverview } from './quest-overview';

const base: QuestOverview = {
  modes: [
    { mode: 'quiz', level: 1, allCompleted: false, lastFailed: false },
    { mode: 'matching', level: 1, allCompleted: false, lastFailed: false },
  ],
  attempts: [], lastCompletedMode: null,
};

describe('saved quest navigation', () => {
  it('starts new players at level one and handles passed, failed and final levels', () => {
    expect(homeAction(base)?.label).toBe('Play Level 1');
    const status = { ...base.modes[0], level: 3 };
    expect(homeAction({ ...base, modes: [status] })?.label).toBe('Continue to Level 3');
    expect(homeAction({ ...base, modes: [{ ...status, lastFailed: true }] })?.label).toBe('Retry Level 3');
    expect(homeAction({ ...base, modes: [{ ...status, level: 5, allCompleted: true }] })?.label).toBe('Replay Level 5');
  });
  it('resumes the most recent non-daily attempt and keeps mode progress independent', () => {
    const quiz = { sessionId: 'quiz-id', mode: 'quiz' as const, level: 1, answered: 5, total: 10, updatedAt: '2026-01-02' };
    const matching = { sessionId: 'match-id', mode: 'matching' as const, level: 1, answered: 3, total: 6, updatedAt: '2026-01-01' };
    const daily = { ...quiz, mode: 'daily_challenge' as const };
    const overview = { ...base, attempts: [daily, quiz, matching] };
    expect(homeAction(overview)).toMatchObject({ label: 'Resume', detail: 'Bible Trivia · Level 1 · Question 6/10' });
    expect(modeAction(base.modes[1], overview.attempts).href).toBe('/matching?level=1&attempt=match-id');
    expect(attemptLabel(matching)).toBe('3/6 pairs matched');
    expect(attemptHref('quiz', 1, quiz)).toContain('attempt=quiz-id');
  });

  it('continues the last completed mode before older saved games in other modes', () => {
    const matching = { sessionId: 'match-id', mode: 'matching' as const, level: 1, answered: 0, total: 6, updatedAt: '2026-01-01T10:00:00Z' };
    const overview: QuestOverview = { ...base, modes: [{ ...base.modes[0], level: 2 }, base.modes[1]],
      attempts: [matching], lastCompletedMode: 'quiz', lastCompletedAt: '2026-01-02T10:00:00Z' };
    expect(homeAction(overview)).toMatchObject({ label: 'Continue to Level 2', href: '/quiz?level=2&mode=quiz' });
    expect(modeAction(base.modes[1], overview.attempts).label).toBe('Resume');
    expect(homeAction({ ...overview, attempts: [{ ...matching, updatedAt: '2026-01-03T10:00:00Z' }] })?.label).toBe('Resume');
  });

  it('ignores stale attempts below the current level even when recently updated', () => {
    const stale = { sessionId: 'old', mode: 'quiz' as const, level: 1, answered: 2, total: 10, updatedAt: '2026-01-03T10:00:00Z' };
    const overview: QuestOverview = { ...base, modes: [{ ...base.modes[0], level: 2 }],
      attempts: [stale], lastCompletedMode: 'quiz', lastCompletedAt: '2026-01-02T10:00:00Z' };
    expect(homeAction(overview)).toMatchObject({ label: 'Continue to Level 2', href: '/quiz?level=2&mode=quiz' });
    expect(modeAction(overview.modes[0], overview.attempts).href).toBe('/quiz?level=2&mode=quiz');
  });

  it('supports levels beyond five and uses the published item count', () => {
    const status = { ...base.modes[1], level: 42, itemCount: 6, lastFailed: true };
    expect(modeAction(status, [])).toMatchObject({ label: 'Retry Level 42', href: '/matching?level=42' });
    expect(levelItemCount(status)).toBe(6);
    expect(levelItemCount({ ...base.modes[0], itemCount: 10 })).toBe(10);
    expect(modeAction({ ...status, allCompleted: true }, []).label).toBe('Replay Level 42');
  });

  it('does not offer an unpublished level', () => {
    const unavailable = { ...base.modes[0], maxLevel: 0 };
    expect(modeAction(unavailable, [])).toMatchObject({ label: 'No levels available', href: null });
    expect(homeAction({ ...base, modes: [unavailable] })).toBeNull();
    expect(homeAction({ ...base, modes: [unavailable, base.modes[1]] })?.href).toBe('/matching?level=1');
  });
});

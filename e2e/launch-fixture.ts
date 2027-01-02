import type { BrowserContext, Page } from '@playwright/test';
import { session, user } from './fixture.cjs';

const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const questions = Array.from({ length: 10 }, (_, i) => ({
  id: uuid(i + 1), type: 'multiple_choice', question: `Bible question ${i + 1}`,
  options: [{ id: 'right', text: 'Correct choice' }, { id: 'wrong', text: 'Other choice' }],
}));
const leftItems = Array.from({ length: 6 }, (_, i) => ({ id: uuid(101 + i), text: `Person ${i + 1}` }));
const rightItems = Array.from({ length: 6 }, (_, i) => ({ id: uuid(201 + i), text: `Description ${i + 1}` }));

/** Browser-only fixture. It exercises real UI interactions with isolated, synthetic API state. */
export async function launchFixture(context: BrowserContext, page: Page, player = 1) {
  const id = `11111111-1111-4111-8111-${String(player).padStart(12, '0')}`;
  const profile = { id, username: `player_${player}`, displayName: `Player ${player}`, avatarUrl: null, createdAt: user.created_at };
  const auth = session();
  const payload = { sub: id, role: 'authenticated', exp: auth.expires_at };
  auth.user = { ...auth.user, id, email: `player${player}@example.invalid` };
  auth.access_token = auth.access_token.split('.')[0] + '.' + Buffer.from(JSON.stringify(payload)).toString('base64url') + '.fixture';
  await context.addCookies([{ name: 'sb-127-auth-token', value: 'base64-' + Buffer.from(JSON.stringify(auth)).toString('base64url'), url: 'http://127.0.0.1:3210' }]);
  const attempts = new Map<string, { mode: 'quiz' | 'matching'; answers: Record<string, unknown>; matches: Record<string, string>; completed: boolean }>();
  let xp = 0;
  let nextId = 1000;
  function payloadFor(sessionId: string) {
    const a = attempts.get(sessionId)!;
    return a.mode === 'quiz'
      ? { kind: 'quiz', mode: 'quiz', level: 1, sessionId, questions, totalQuestions: 10, totalXp: xp, savedAnswers: a.answers }
      : { kind: 'matching', level: 1, sessionId, session: { totalPairs: 6 }, leftItems, rightItems, matches: a.matches, heartsRemaining: 5, totalXp: xp };
  }
  await page.route('**/api/**', async route => {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    if (path.startsWith('/api/auth/')) return route.continue();
    const body = request.postDataJSON() || {};
    let data: unknown;
    if (path === '/api/daily-login') data = { today: '2027-01-01', claimedToday: true, lastDay: 1, nextDay: 2, nextReset: '2099-01-01T00:00:00Z', rewards: [] };
    else if (path === '/api/landing/player') return route.fulfill({ json: { player: { name: profile.displayName, overview: null, dailyCompleted: false } } });
    else if (path === '/api/user') data = {
      profile, stats: { totalXp: xp, level: 1, currentStreak: 1, accuracy: 0 },
      levelProgress: { progressPercent: 0 }, recentActivity: { quizzes: [], matching: [] }, achievements: [], dailyChallengeHistory: [],
    };
    else if (path === '/api/attempts' && request.method() === 'GET') data = {
      modes: ['quiz', 'matching', 'daily_challenge', 'practice_mistakes'].map(mode => ({ mode, level: 1, maxLevel: 19, itemCount: mode === 'matching' ? 6 : 10 })),
      attempts: [...attempts.entries()].filter(([, a]) => !a.completed).map(([sessionId, a]) => ({
        sessionId, mode: a.mode, level: 1, answered: Object.keys(a.mode === 'quiz' ? a.answers : a.matches).length, total: a.mode === 'quiz' ? 10 : 6,
      })),
    };
    else if (path === '/api/attempts') data = payloadFor(body.sessionId);
    else if (path === '/api/quiz/preload' || path === '/api/matching/preload') {
      const sessionId = uuid(nextId++);
      attempts.set(sessionId, { mode: path.includes('matching') ? 'matching' : 'quiz', answers: {}, matches: {}, completed: false });
      data = payloadFor(sessionId);
    } else if (path === '/api/quiz' || path === '/api/matching') {
      const a = attempts.get(body.sessionId);
      if (!a) return route.fulfill({ status: 404, json: { success: false } });
      if (body.complete) {
        a.completed = true;
        const count = Object.keys(a.mode === 'quiz' ? a.answers : a.matches).length;
        data = { correctAnswers: count, totalQuestions: 10, pairsMatched: count, totalPairs: 6, score: 100, xpEarned: count * 10, passed: true, nextLevel: 2, totalXp: xp };
      } else if (a.mode === 'quiz') {
        if (!a.answers[body.questionId]) xp += 10;
        const feedback = { isCorrect: body.selectedOptionId === 'right', correctAnswerId: 'right', explanation: 'Review the Scripture reference.', scriptureReference: 'Genesis 1', xpEarned: 10, totalXp: xp };
        a.answers[body.questionId] = { selected: body.selectedOptionId, feedback };
        data = feedback;
      } else {
        const matched = leftItems.findIndex(x => x.id === body.leftId) === rightItems.findIndex(x => x.id === body.rightId);
        if (matched && !a.matches[body.leftId]) { a.matches[body.leftId] = body.rightId; xp += 10; }
        data = { matched, xpEarned: matched ? 10 : 0, totalXp: xp, heartsRemaining: 5, explanation: 'Related Bible concepts.', reference: 'Genesis 1' };
      }
    } else data = [];
    return route.fulfill({ json: { success: true, data, meta: { total: 0, hasMore: false } } });
  });
  return { get xp() { return xp; }, attempts };
}

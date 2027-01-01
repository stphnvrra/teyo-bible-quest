import { test, expect, type BrowserContext, type Page } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
import { session, user } from './fixture.cjs';

async function setup(context: BrowserContext, page: Page) {
  await context.addCookies([{
    name: 'sb-127-auth-token',
    value: 'base64-' + Buffer.from(JSON.stringify(session())).toString('base64url'),
    url: 'http://127.0.0.1:3210',
  }]);
  await page.route('**/api/**', async route => {
    const path = new URL(route.request().url()).pathname;
    if (path.startsWith('/api/auth/')) return route.continue();
    const profile = { id: user.id, username: 'test_player', displayName: 'Test Player', avatarUrl: null, createdAt: user.created_at };
    const overview = {
      modes: (['quiz', 'matching', 'daily_challenge', 'practice_mistakes'] as const).map(mode => ({
        mode, level: 1, maxLevel: 19, itemCount: mode === 'matching' ? 6 : 10, allCompleted: false, lastFailed: false,
      })),
      attempts: [], lastCompletedMode: null, lastCompletedAt: null,
    };
    const data = path === '/api/user' ? {
      profile, stats: { totalXp: 80, level: 1, currentStreak: 1, accuracy: 80 },
      levelProgress: { progressPercent: 80 }, recentActivity: { quizzes: [], matching: [] },
      achievements: [{ id: 'badge', name: 'First Steps', description: 'Complete a game.', xpReward: 10, earnedAt: user.created_at }],
      dailyChallengeHistory: [],
    } : path === '/api/attempts' ? overview
      : path === '/api/leaderboard' ? []
      : path === '/api/quiz/preload' ? {
        kind: 'quiz', mode: 'quiz', level: 1, sessionId: '00000000-0000-4000-8000-000000000001', totalQuestions: 10, totalXp: 80,
        questions: [{ id: 'q1', type: 'multiple_choice', question: 'Who built the ark?', options: [{ id: 'a', text: 'Noah' }, { id: 'b', text: 'Moses' }] }],
      } : path === '/api/matching/preload' ? {
        kind: 'matching', level: 1, sessionId: '00000000-0000-4000-8000-000000000002', session: { totalPairs: 6 },
        leftItems: [{ id: 'l1', text: 'Noah' }], rightItems: [{ id: 'r1', text: 'Ark' }], matches: {}, totalXp: 80,
      } : [];
    return route.fulfill({ json: { success: true, data, meta: { total: 0, hasMore: false } } });
  });
}

test('navigation pages and cards fit mobile, tablet and desktop', async ({ context, page }) => {
  test.setTimeout(240000);
  await setup(context, page);
  const pages = [
    ['/dashboard', 'Game Modes'], ['/daily', 'Daily Challenge'], ['/achievements', 'Achievements'],
    ['/leaderboard', 'Leaderboard'], ['/history', 'History'], ['/settings', 'Settings'],
    ['/quiz', 'Who built the ark?'], ['/matching', 'Connect the related items'],
  ];
  for (const [path, title] of pages) {
    await page.goto(path);
    await expect(page.getByRole('heading', { name: title, exact: true }).first()).toBeVisible({ timeout: 30000 });
    for (const width of [320, 390, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    }
  }
  await page.goto('/dashboard');
  await expect(page.locator('[data-mode="quiz"]')).toBeVisible();
  await expect(page.locator('[data-mode="quiz"]')).toHaveCSS('background-color', 'rgb(255, 252, 244)');
  for (const [mode, art] of [['quiz', 'trivia'], ['matching', 'matching'], ['daily', 'daily'], ['practice', 'practice']]) {
    await expect(page.locator(`[data-mode="${mode}"]`)).toHaveCSS('background-image', new RegExp(`/assets/card-art/${art}\\.svg`));
  }
  if (process.env.TEYO_CAPTURE_CARD_UI === '1') {
    await mkdir('docs/screenshots/card-ui', { recursive: true });
    for (const width of [390, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await page.screenshot({ path: `docs/screenshots/card-ui/dashboard-${width}.png`, fullPage: true, animations: 'disabled' });
    }
  }
});

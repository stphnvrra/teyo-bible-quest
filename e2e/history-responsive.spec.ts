import { test, expect } from '@playwright/test';
import { session } from './fixture.cjs';

test('history filters and round details work across screen sizes', async ({ context, page }) => {
  const origin = 'http://127.0.0.1:3210';
  await context.addCookies([{ name: 'sb-127-auth-token', value: 'base64-' + Buffer.from(JSON.stringify(session())).toString('base64url'), url: origin }]);
  await page.route('**/api/user/history?*', async route => {
    const matching = new URL(route.request().url()).searchParams.get('type') === 'matching';
    const data = matching
      ? [{ id: 'm1', pairs_matched: 2, total_pairs: 6, time_seconds: 45, xp_earned: 20, started_at: '2026-12-01T12:00:00Z', completed_at: null }]
      : [
        { id: 'q1', mode: 'quiz', correct_answers: 8, total_questions: 10, score: 80, xp_earned: 80, started_at: '2026-12-01T12:00:00Z', completed_at: '2026-12-01T12:05:00Z' },
        { id: 'q2', mode: 'practice_mistakes', correct_answers: 3, total_questions: 10, score: 0, xp_earned: 30, started_at: '2026-12-01T12:00:00Z', completed_at: null },
      ];
    await route.fulfill({ json: { success: true, data } });
  });
  await page.goto('/history');
  await expect(page.getByRole('combobox', { name: 'Game mode' })).toBeVisible();
  await expect(page.getByText('Difficulty', { exact: true })).toHaveCount(0);
  for (const width of [360, 390, 768, 1024, 1366, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    await expect(page.getByRole('heading', { name: 'Practice Mistakes' })).toBeVisible();
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
  await page.getByRole('combobox', { name: 'Game mode' }).selectOption('practice_mistakes');
  await expect(page.getByRole('heading', { name: 'Bible Trivia' })).toHaveCount(0);
  await page.getByText('Review round').click();
  await expect(page.getByText('Bible questions')).toBeVisible();
  await page.getByRole('button', { name: 'Matching' }).click();
  await expect(page.getByText('2 of 6 pairs matched')).toBeVisible();
  await expect(page.getByRole('combobox', { name: 'Game mode' })).toHaveCount(0);
});

import { test, expect } from '@playwright/test';
import { session, user } from './fixture.cjs';

test('daily rewards claim once and fit common screen sizes', async ({ context, page }) => {
  await context.addCookies([{
    name: 'sb-127-auth-token',
    value: 'base64-' + Buffer.from(JSON.stringify(session())).toString('base64url'),
    url: 'http://127.0.0.1:3210',
  }]);
  let claimed = false;
  let posts = 0;
  const rewards = [10, 15, 20, 15, 25, 20, 40].map((xp, i) => ({
    day: i + 1, xp, badge: [2, 4, 6].includes(i) ? { id: String(i), name: ['Morning Reader', 'Steady Reader', 'Weekly Reader'][[2, 4, 6].indexOf(i)], owned: false } : null,
  }));
  const status = () => ({
    today: '2027-01-01', claimedToday: claimed, lastDay: claimed ? 1 : null, nextDay: claimed ? 2 : 1,
    nextReset: '2099-01-02T00:00:00Z', rewards,
  });
  await page.route('**/api/**', async route => {
    const path = new URL(route.request().url()).pathname;
    if (path === '/api/daily-login') {
      if (route.request().method() === 'POST') {
        posts++;
        const wasClaimed = claimed;
        claimed = true;
        return route.fulfill({ json: { success: true, data: { claimed: !wasClaimed, awardedXp: wasClaimed ? 0 : 10, awardedBadge: null, status: status() } } });
      }
      return route.fulfill({ json: { success: true, data: status() } });
    }
    if (path.startsWith('/api/auth/')) return route.continue();
    const data = path === '/api/user' ? {
      profile: { id: user.id, username: 'test_player', displayName: 'Test Player' },
      stats: { totalXp: 0, level: 1 }, achievements: [], dailyChallengeHistory: [],
    } : path === '/api/attempts' ? { modes: [], attempts: [] } : [];
    return route.fulfill({ json: { success: true, data } });
  });
  await page.goto('/daily');
  await expect(page.getByRole('heading', { name: 'Daily login rewards' })).toBeVisible();
  await expect(page.getByRole('list', { name: 'Daily rewards' }).getByRole('listitem')).toHaveCount(7);
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    if (process.env.TEYO_REWARD_SCREENSHOTS === '1' && [390, 1440].includes(width)) {
      await page.getByRole('region', { name: 'Daily login rewards' }).screenshot({ path: `/tmp/teyo-daily-${width}.png` });
    }
  }
  await page.getByRole('button', { name: 'Claim Day 1 · +10 XP' }).click();
  await expect(page.getByRole('status')).toContainText('Collected +10 XP');
  await expect(page.getByRole('button', { name: 'Collected today' })).toBeDisabled();
  expect(posts).toBe(1);
  await page.reload();
  await expect(page.getByRole('button', { name: 'Collected today' })).toBeDisabled();
  expect(posts).toBe(1);
});

import { test, expect, type Page, type BrowserContext } from '@playwright/test';
import { existsSync } from 'node:fs';
import { session, user } from './fixture.cjs';

const chrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
test.use({ launchOptions: { args: ['--mute-audio'], ...(existsSync(chrome) ? { executablePath: chrome } : {}) } });

async function savedSession(context: BrowserContext) {
  await context.addCookies([{
    name: 'sb-127-auth-token',
    value: 'base64-' + Buffer.from(JSON.stringify(session())).toString('base64url'),
    url: 'http://127.0.0.1:3210',
  }]);
}

async function mockRewards(page: Page, options: { rollover?: boolean } = {}) {
  let claimed = false;
  let day = 1;
  let posts = 0;
  let loginRequests = 0;
  let reset = 0;
  const rewards = [10, 15, 20, 15, 25, 20, 40].map((xp, i) => ({
    day: i + 1, xp, badge: [2, 4, 6].includes(i) ? { id: String(i), name: 'Reader', owned: false } : null,
  }));
  const status = () => ({
    today: `2027-01-0${day}`, claimedToday: claimed, lastDay: claimed ? day : day === 1 ? null : day - 1,
    nextDay: claimed ? day + 1 : day, nextReset: new Date(options.rollover && day === 1 ? (reset ||= Date.now() + 8000) : Date.now() + 86400000).toISOString(), rewards,
  });
  await page.route('**/api/**', async route => {
    const path = new URL(route.request().url()).pathname;
    if (path === '/api/auth/login') loginRequests++;
    if (path === '/api/daily-login') {
      if (route.request().method() === 'POST') {
        posts++;
        const wasClaimed = claimed;
        claimed = true;
        return route.fulfill({ json: { success: true, data: { claimed: !wasClaimed, awardedXp: wasClaimed ? 0 : rewards[day - 1].xp, awardedBadge: null, status: status() } } });
      }
      return route.fulfill({ json: { success: true, data: status() } });
    }
    if (path.startsWith('/api/auth/')) return route.continue();
    if (path === '/api/landing/player') return route.fulfill({ json: { player: { name: 'Test Player', overview: null, dailyCompleted: false } } });
    const data = path === '/api/user' ? {
      profile: { id: user.id, username: 'test_player', displayName: 'Test Player', avatarUrl: null },
      stats: { totalXp: 0, level: 1 }, levelProgress: { progressPercent: 0 },
      recentActivity: { quizzes: [], matching: [] }, achievements: [], dailyChallengeHistory: [],
    } : path === '/api/attempts' ? {
      modes: ['quiz', 'matching', 'daily_challenge', 'practice_mistakes'].map(mode => ({
        mode, level: 1, maxLevel: 19, itemCount: 10, allCompleted: false, lastFailed: false,
      })), attempts: [], lastCompletedMode: null, lastCompletedAt: null,
    } : [];
    return route.fulfill({ json: { success: true, data } });
  });
  return {
    posts: () => posts, loginRequests: () => loginRequests,
    nextDay: () => { day = 2; claimed = false; },
  };
}

test('saved sessions see the daily modal on both home routes and can collect once at every screen size', async ({ context, page }) => {
  test.setTimeout(120000);
  await savedSession(context);
  const api = await mockRewards(page);
  for (const width of [390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    const modal = page.getByRole('dialog', { name: 'Daily login rewards' });
    await expect(modal).toBeVisible();
    await expect(modal.getByRole('button', { name: 'Claim Day 1 · +10 XP' })).toBeVisible();
    const box = await modal.boundingBox();
    expect(box!.x).toBeGreaterThanOrEqual(0);
    expect(box!.x + box!.width).toBeLessThanOrEqual(width);
    await expect.poll(() => modal.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
    if (process.env.TEYO_REWARD_SCREENSHOTS === '1') {
      await modal.screenshot({ path: `/tmp/teyo-reward-modal-${width}.png` });
    }
    await modal.getByRole('button', { name: 'Close daily rewards' }).click();
    await expect(modal).toHaveCount(0);
  }
  await page.goto('/dashboard');
  const modal = page.getByRole('dialog', { name: 'Daily login rewards' });
  await expect(modal).toBeVisible();
  await modal.getByRole('button', { name: 'Claim Day 1 · +10 XP' }).click();
  await expect(modal.getByRole('status')).toContainText('Collected +10 XP');
  await modal.getByRole('button', { name: 'Back to home' }).click();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Welcome back, Test Player!' })).toBeVisible();
  await expect(modal).toHaveCount(0);
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1, name: 'Begin Your Bible Quest' })).toBeVisible();
  await expect(modal).toHaveCount(0);
  expect(api.posts()).toBe(1);
  expect(api.loginRequests()).toBe(0);
});

test('a saved session gets the next UTC reward without signing in again', async ({ context, page }) => {
  await savedSession(context);
  const api = await mockRewards(page, { rollover: true });
  await page.goto('/dashboard');
  const modal = page.getByRole('dialog', { name: 'Daily login rewards' });
  await expect(modal).toBeVisible();
  await modal.getByRole('button', { name: 'Claim Day 1 · +10 XP' }).click();
  await expect(modal.getByRole('status')).toContainText('Collected +10 XP');
  await modal.getByRole('button', { name: 'Back to home' }).click();
  api.nextDay();
  await expect(modal.getByRole('button', { name: 'Claim Day 2 · +15 XP' })).toBeVisible({ timeout: 20000 });
  expect(api.loginRequests()).toBe(0);
});

test('guests do not receive a reward prompt or request private rewards', async ({ page }) => {
  let rewardRequests = 0;
  await page.route('**/api/daily-login', route => {
    rewardRequests++;
    return route.fulfill({ status: 401, json: { success: false } });
  });
  const checked = page.waitForResponse(response => response.url().includes('/api/landing/player'));
  await page.goto('/');
  await checked;
  await expect(page.getByRole('heading', { level: 1, name: 'Begin Your Bible Quest' })).toBeVisible();
  await expect(page.getByRole('dialog', { name: 'Daily login rewards' })).toHaveCount(0);
  expect(rewardRequests).toBe(0);
});

test('dashboard rewards remain available when player data fails', async ({ context, page }) => {
  await savedSession(context);
  await mockRewards(page);
  await page.route('**/api/user', route => route.fulfill({ status: 503, json: { success: false } }));
  await page.goto('/dashboard');
  await expect(page.getByRole('dialog', { name: 'Daily login rewards' })).toBeVisible();
});

test('a fresh login opens the daily reward on the dashboard', async ({ context, page }) => {
  await mockRewards(page);
  await page.route('**/api/auth/login', async route => {
    await savedSession(context);
    await route.fulfill({ json: { success: true } });
  });
  await page.goto('/login');
  await page.getByRole('textbox', { name: 'Username' }).fill('test_player');
  await page.getByLabel('Password', { exact: true }).fill('test-password');
  await page.getByRole('button', { name: 'Log In' }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByRole('dialog', { name: 'Daily login rewards' })).toBeVisible();
});

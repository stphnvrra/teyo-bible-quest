import { expect, test } from '@playwright/test';
import { existsSync } from 'node:fs';
import { session, user } from './fixture.cjs';

const chrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
test.use({ launchOptions: { args: ['--mute-audio'], ...(existsSync(chrome) ? { executablePath: chrome } : {}) }, reducedMotion: 'reduce' });

test('landing reflows and guide stays in the corner through the entire page', async ({ page }) => {
  test.setTimeout(120000);
  for (const [width, height] of [[320, 740], [390, 844], [600, 900], [768, 1024], [1024, 768], [1626, 951]]) {
    await page.setViewportSize({ width, height });
    await page.goto('/');
    const guide = page.getByRole('button', { name: 'Open Jesus guide' });
    await expect(guide).toBeVisible();
    await expect(page.getByText('Bible Trivia · No account needed')).toHaveCount(0);
    await expect(page.getByRole('heading', { name: 'Begin Your Bible Quest', exact: true })).toBeVisible();
    // Use stable section identities while client-only previews hydrate.
    for (const selector of ['main > section:first-child', '#modes', '#preview', '#scripture', '#progress', '#how-to-play', '#community', 'main > section:last-child']) {
      const section = page.locator(`${selector}:visible`);
      await expect(section).toBeVisible();
      await section.scrollIntoViewIfNeeded();
      const layout = await page.evaluate(() => ({
        width: document.documentElement.scrollWidth, viewport: innerWidth,
        guide: document.querySelector('aside[aria-label="Jesus guide"] button[aria-label="Open Jesus guide"]')?.getBoundingClientRect().toJSON(),
      }));
      expect(layout.width).toBeLessThanOrEqual(layout.viewport);
      expect(layout.guide!.right).toBeLessThanOrEqual(width);
      expect(height - layout.guide!.bottom).toBeLessThan(40);
    }
    await guide.click();
    await expect(page.getByRole('button', { name: 'Close guide' })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(guide).toBeFocused();
  }
});

test('guide clears mobile navigation on signed-in pages', async ({ context, page }) => {
  await context.addCookies([{ name: 'sb-127-auth-token', value: 'base64-' + Buffer.from(JSON.stringify(session())).toString('base64url'), url: 'http://127.0.0.1:3210' }]);
  await page.route('**/api/**', route => {
    const path = new URL(route.request().url()).pathname;
    const data = path === '/api/user' ? { profile: { id: user.id, username: 'test', displayName: 'Test', avatarUrl: null }, stats: { totalXp: 0, level: 1 }, recentActivity: { quizzes: [], matching: [] }, achievements: [] } : {};
    return route.fulfill({ json: { success: true, data } });
  });
  for (const [width, height] of [[390, 844], [768, 1024], [1440, 900]]) {
    await page.setViewportSize({ width, height });
    await page.goto('/settings');
    const guide = page.getByRole('button', { name: 'Open Jesus guide' });
    await expect(guide).toBeVisible();
    const box = (await guide.boundingBox())!;
    const nav = page.getByRole('navigation', { name: 'Mobile navigation' });
    if (width < 768) {
      await expect(nav).toBeVisible();
      await expect.poll(async () => {
        const guideBox = (await guide.boundingBox())!;
        const navBox = (await nav.boundingBox())!;
        return navBox.y - guideBox.y - guideBox.height;
      }).toBeGreaterThanOrEqual(16);
    }
    else expect(height - box.y - box.height).toBeLessThan(40);
    await guide.click();
    await expect(page.getByRole('button', { name: 'Close guide' })).toBeVisible();
    await page.getByRole('button', { name: 'Close guide' }).click();
  }
});

test('landing controls remain usable on mobile and desktop', async ({ page }) => {
  test.setTimeout(90000);
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 850 });
    await page.goto('/');
    if (width < 768) {
      const menu = page.getByRole('button', { name: 'Open menu' });
      await menu.click();
      await expect(page.getByRole('navigation', { name: 'Mobile landing navigation' })).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(menu).toBeFocused();
    }
    await page.getByRole('button', { name: /Cana/ }).click();
    await expect(page.getByText('Correct!', { exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Try again' }).click();
    await expect(page.getByRole('button', { name: /Cana/ })).toBeEnabled();
    await page.getByRole('button', { name: 'Next scene' }).click();
    await expect(page.getByRole('heading', { name: 'Galilee' })).toBeVisible();
    await page.getByRole('button', { name: 'Previous scene' }).click();
    await expect(page.getByRole('heading', { name: 'Bethlehem' })).toBeVisible();
    await page.getByRole('button', { name: 'Replay demo' }).click();
    await page.getByRole('navigation', { name: 'Footer navigation' }).scrollIntoViewIfNeeded();
    await expect(page.getByRole('navigation', { name: 'Footer navigation' })).toBeVisible();
  }
});

test('signed-in landing navigation shows the saved profile picture', async ({ context, page }) => {
  await context.addCookies([{ name: 'sb-127-auth-token', value: 'base64-' + Buffer.from(JSON.stringify(session())).toString('base64url'), url: 'http://127.0.0.1:3210' }]);
  await page.route('**/api/landing/player', route => route.fulfill({
    json: { player: { name: 'Test Player', avatarUrl: '/teyo-logo.png', overview: null, dailyCompleted: false } },
  }));
  for (const width of [320, 469, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 850 });
    await page.goto('/');
    const profile = page.getByRole('link', { name: 'Player profile, Test Player' });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    // The compact header hides the “Bible Quest” wordmark at mobile widths.
    const brand = (await page.getByRole('link', { name: /^TEYO (?:Bible Quest )?Scripture Adventure home$/ }).boundingBox())!;
    if (width <= 1000) {
      await expect(profile).toHaveCount(0);
      const dashboard = (await page.getByRole('link', { name: 'Dashboard', exact: true }).first().boundingBox())!;
      expect(brand.x + brand.width).toBeLessThanOrEqual(dashboard.x);
      await page.getByRole('button', { name: 'Open menu' }).click();
      const menu = page.getByRole('navigation', { name: 'Mobile landing navigation' });
      await expect(menu.getByRole('link', { name: /Test Player/ }).locator('img')).toBeVisible();
      await page.keyboard.press('Escape');
    } else {
      await expect(profile).toBeVisible();
      await expect(profile.locator('img')).toHaveJSProperty('complete', true);
      const avatar = (await profile.boundingBox())!;
      expect(brand.x + brand.width).toBeLessThanOrEqual(avatar.x);
      expect(avatar.x + avatar.width).toBeLessThanOrEqual(width);
    }
  }
});

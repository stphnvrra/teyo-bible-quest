import { expect, test } from '@playwright/test';
import { launchFixture } from './launch-fixture';

for (const width of [320, 375, 411, 480, 768, 1191]) {
  test(`game header stays aligned at ${width}px`, async ({ context, page }) => {
    await launchFixture(context, page);
    await page.setViewportSize({ width, height: 950 });
    for (const route of ['/quiz?level=1&mode=quiz', '/matching?level=1']) {
      await page.goto(route);
      const header = page.locator('header').first();
      const level = header.getByRole('group', { name: /Level 1/ });
      const xp = header.getByRole('status', { name: /\d+ XP/ });
      const counter = header.getByText(/^\d+ \/ \d+$/);
      await expect(level).toBeVisible();
      await expect(xp).toBeVisible();
      await expect(counter).toBeVisible();
      const [l, x, c] = await Promise.all([level.boundingBox(), xp.boundingBox(), counter.boundingBox()]);
      expect(l && x && c).toBeTruthy();
      expect(l!.x + l!.width).toBeLessThanOrEqual(x!.x);
      expect(x!.x + x!.width).toBeLessThanOrEqual(c!.x);
      expect(Math.abs((x!.y + x!.height / 2) - (c!.y + c!.height / 2))).toBeLessThan(2);
      expect(c!.x + c!.width).toBeLessThanOrEqual(width);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    }
  });
}

test('brand and illustrated logout work in sidebar and mobile menu', async ({ context, page }) => {
  await launchFixture(context, page);
  await page.setViewportSize({ width: 1191, height: 950 });
  await page.goto('/dashboard');
  const subtitle = page.locator('.ui-sidebar .teyo-wordmark-subtitle:visible');
  await expect(subtitle).toBeVisible();
  expect(await subtitle.evaluate(el => getComputedStyle(el, '::before').content)).toBe('none');
  const logout = page.locator('.ui-sidebar:visible').getByRole('button', { name: 'Log out' });
  await expect(logout.locator('[data-game-icon="logout"]')).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole('button', { name: 'More' }).click();
  const dialog = page.getByRole('dialog', { name: 'Explore' });
  await expect(dialog.getByRole('button', { name: 'Log out' }).locator('[data-game-icon="logout"]')).toBeVisible();
  await dialog.getByRole('button', { name: 'Close menu' }).click();
  await expect(dialog).not.toBeVisible();
});

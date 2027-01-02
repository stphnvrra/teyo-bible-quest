import { expect, test } from '@playwright/test';

for (const viewport of [
  { width: 390, height: 844 },
  { width: 768, height: 1024 },
  { width: 1440, height: 900 },
]) {
  test(`auth landscapes at ${viewport.width}px`, async ({ page, request }) => {
    await page.setViewportSize(viewport);
    for (const [route, image] of [
      ['/login', 'login-galilee.webp'],
      ['/register', 'signup-judea.webp'],
    ]) {
      await page.goto(route);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      const main = page.locator('main').first();
      await expect.poll(() => main.evaluate(el => getComputedStyle(el, '::before').backgroundImage)).toContain(image.replace('.webp', '-'));
      const asset = await request.get(`/assets/backgrounds/${image}`);
      expect(asset.ok()).toBeTruthy();
      expect(asset.headers()['content-type']).toContain('image/webp');
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBeTruthy();
      if (route === '/register') {
        await page.getByRole('button', { name: 'Start Journey' }).click();
        await page.getByRole('button', { name: 'Continue' }).click();
        await page.getByRole('button', { name: 'Create Profile' }).click();
        await expect.poll(() => main.evaluate(el => getComputedStyle(el, '::before').backgroundImage)).toContain(image.replace('.webp', '-'));
      }
    }
  });
}

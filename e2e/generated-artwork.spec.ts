import { expect, test } from '@playwright/test';

for (const { width, height, scene } of [
  { width: 390, height: 844, scene: 'mobile' },
  { width: 768, height: 1024, scene: 'tablet' },
  { width: 1440, height: 900, scene: 'desktop' },
]) {
  test(`generated artwork CSS loads on public pages at ${width}px`, async ({ page, request }) => {
    await page.setViewportSize({ width, height });
    const stylesheet = await request.get('/image-variants.css');
    expect(stylesheet.ok()).toBeTruthy();
    expect(await stylesheet.text()).toContain('--image-jerusalem-mobile');

    for (const route of ['/', '/login', '/register']) {
      const response = await page.goto(route);
      expect(response?.status()).toBe(200);
      await expect.poll(() => page.evaluate(() =>
        getComputedStyle(document.documentElement).getPropertyValue('--game-scene-image').trim(),
      )).toContain(`jerusalem-${scene}-`);
    }
  });
}

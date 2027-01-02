import { test, expect } from '@playwright/test';
import { publicImage } from '../src/lib/public-image';

test.use({ serviceWorkers: 'allow' });

test('public artwork persists offline without caching account data', async ({ context, page }) => {
  test.skip(process.env.TEYO_E2E_IMAGE_CACHE !== '1', 'Requires the opt-in production worker test build');
  await page.goto('/');
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
    if (!navigator.serviceWorker.controller) {
      await new Promise<void>(resolve => navigator.serviceWorker.addEventListener('controllerchange', () => resolve(), { once: true }));
    }
  });
  const image = publicImage('/assets/landing/bible-quest-hero.webp');
  const bytes = await page.evaluate(async url => (await (await fetch(url)).arrayBuffer()).byteLength, image);
  expect(bytes).toBeGreaterThan(1000);
  const optimized = '/_next/image?url=' + encodeURIComponent(image) + '&w=640&q=75';
  const optimizedBytes = await page.evaluate(async url => {
    const response = await fetch(url);
    if (!response.ok) throw new Error('Image optimization failed');
    return (await response.arrayBuffer()).byteLength;
  }, optimized);
  expect(optimizedBytes).toBeGreaterThan(1000);
  const keys = await page.evaluate(async () => {
    const names = (await caches.keys()).filter(name => name.startsWith('teyo-public-images-'));
    const requests = (await Promise.all(names.map(async name => (await caches.open(name)).keys()))).flat();
    return requests.map(request => request.url);
  });
  expect(keys.some(url => url.endsWith(image))).toBe(true);
  expect(keys.every(url => !new URL(url).pathname.startsWith('/api/'))).toBe(true);
  await context.setOffline(true);
  try {
    const offlineBytes = await page.evaluate(async url => (await (await fetch(url, { cache: 'no-store' })).arrayBuffer()).byteLength, image);
    expect(offlineBytes).toBe(bytes);
    const offlineOptimized = await page.evaluate(async url =>
      (await (await fetch(url, { cache: 'no-store' })).arrayBuffer()).byteLength, optimized);
    expect(offlineOptimized).toBe(optimizedBytes);
  } finally { await context.setOffline(false); }
});

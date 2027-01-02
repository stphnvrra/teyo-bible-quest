import { test, expect } from '@playwright/test';
import { publicImage } from '../src/lib/public-image';
import { launchFixture } from './launch-fixture';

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

test('artwork used by public and player screens remains available offline', async ({ context, page }) => {
  test.skip(process.env.TEYO_E2E_IMAGE_CACHE !== '1', 'Requires the opt-in production worker test build');
  test.setTimeout(240000);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
    if (!navigator.serviceWorker.controller) {
      await new Promise<void>(resolve => navigator.serviceWorker.addEventListener('controllerchange', () => resolve(), { once: true }));
    }
  });
  const assets = new Set<string>();
  const publicRoutes = [['/', 'Begin Your'], ['/login', 'Log In'], ['/register', 'Begin Your Bible Journey']];
  const playerRoutes = [
    ['/dashboard', 'Game Modes'], ['/quiz', 'Bible question 1'],
    ['/matching', 'Connect the related items'], ['/daily', 'Daily Challenge'],
    ['/history', 'History'], ['/leaderboard', 'Leaderboard'],
    ['/achievements', 'Achievements'], ['/settings', 'Settings'],
  ];
  async function visit(path: string, heading: string) {
    await page.goto(path);
    await expect(page.getByRole('heading', { name: new RegExp(heading, 'i') }).first()).toBeVisible({ timeout: 30000 });
    const urls = await page.evaluate(() => {
      const found = new Set<string>();
      const add = (value: string) => {
        try {
          const url = new URL(value, location.href);
          const source = url.pathname === '/_next/image' ? url.searchParams.get('url') : url.pathname;
          if (url.origin === location.origin && source &&
            /^(?:\/assets\/|\/media-cache\/|\/images\/|\/teyo-logo\.png$)/.test(source) &&
            /\.(?:webp|png|jpe?g|svg|avif|ico)$/i.test(source)) found.add(url.href);
        } catch { /* Ignore non-URL image sources such as embedded avatars. */ }
      };
      document.querySelectorAll('img').forEach(img => { if (img.currentSrc) add(img.currentSrc); });
      document.querySelectorAll('*').forEach(element => {
        for (const pseudo of [null, '::before', '::after']) {
          const background = getComputedStyle(element, pseudo).backgroundImage;
          for (const match of background.matchAll(/url\(["']?([^"')]+)["']?\)/g)) add(match[1]);
        }
      });
      return [...found];
    });
    expect(urls.length, path + ' should use bundled artwork').toBeGreaterThan(0);
    urls.forEach(url => assets.add(url));
  }
  for (const [path, heading] of publicRoutes) await visit(path, heading);
  await launchFixture(context, page);
  for (const [path, heading] of playerRoutes) await visit(path, heading);

  const urls = [...assets];
  expect(urls.length).toBeGreaterThan(10);
  // Populate the worker cache with the exact URLs used by the screens.
  async function readAssets() {
    return page.evaluate(async urls => {
      const results: Array<{ url: string; bytes: number }> = [];
      for (let i = 0; i < urls.length; i += 6) {
        results.push(...await Promise.all(urls.slice(i, i + 6).map(async url => {
          const response = await fetch(url, { cache: 'no-store' });
          if (!response.ok || !response.headers.get('content-type')?.startsWith('image/')) {
            throw new Error('Artwork unavailable: ' + url);
          }
          return { url, bytes: (await response.arrayBuffer()).byteLength };
        })));
      }
      return results;
    }, urls);
  }
  const online = await readAssets();
  expect(online.every(asset => asset.bytes > 0)).toBe(true);
  const stored = await page.evaluate(async () => {
    const names = (await caches.keys()).filter(name => name.startsWith('teyo-public-images-'));
    return (await Promise.all(names.map(async name => (await caches.open(name)).keys())))
      .flat().map(request => request.url);
  });
  expect(urls.filter(url => !stored.includes(url))).toEqual([]);
  expect(stored.every(url => !new URL(url).pathname.startsWith('/api/'))).toBe(true);
  await context.setOffline(true);
  try { expect(await readAssets()).toEqual(online); }
  finally { await context.setOffline(false); }
});

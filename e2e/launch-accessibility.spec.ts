import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { launchFixture } from './launch-fixture';

test.use({ reducedMotion: 'reduce' });

// Scans use synthetic, isolated API responses and never access production data.
const routes = [
  ['/', 'Begin Your'], ['/login', 'Log In'], ['/register', 'Begin Your Bible Journey'],
  ['/dashboard', 'Game Modes'], ['/quiz', 'Bible question 1'], ['/matching', 'Connect the related items'],
  ['/daily', 'Daily Challenge'], ['/history', 'History'], ['/leaderboard', 'Leaderboard'],
  ['/achievements', 'Achievements'], ['/settings', 'Settings'],
] as const;

for (const width of [390, 768, 1440]) for (const [path, heading] of routes) {
  test(`accessibility: ${path} at ${width}px`, async ({ context, page }, testInfo) => {
    if (!['/', '/login', '/register'].includes(path)) await launchFixture(context, page);
    await page.setViewportSize({ width, height: 844 });
    await page.goto(path);
    await expect(page.getByRole('heading', { name: new RegExp(heading, 'i') }).first()).toBeVisible({ timeout: 30000 });
    if (path === '/') await expect(page.getByRole('link', { name: 'Log In' }).first()).toBeVisible({ timeout: 30000 });
    const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
    await testInfo.attach('axe-results', { body: JSON.stringify(results.violations, null, 2), contentType: 'application/json' });
    expect(results.violations.map(v => ({ id: v.id, nodes: v.nodes.map(n => n.target) }))).toEqual([]);
  });
}

test('keyboard users can open and dismiss navigation and the guide', async ({ context, page }) => {
  await launchFixture(context, page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/dashboard');
  const more = page.getByRole('button', { name: 'More' });
  await expect(more).toBeVisible({ timeout: 30000 });
  await more.focus();
  await page.keyboard.press('Enter');
  const dialog = page.getByRole('dialog', { name: 'Explore' });
  await expect(dialog).toBeVisible();
  await expect.poll(() => page.evaluate(() => !!document.activeElement?.closest('dialog'))).toBe(true);
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(more).toBeFocused();
  const guide = page.getByRole('button', { name: 'Open Jesus guide' });
  await guide.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('button', { name: 'Close guide' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(guide).toBeFocused();
});

test('login fields and password visibility support keyboard operation', async ({ page }) => {
  await page.goto('/login');
  const username = page.getByLabel('Username');
  const password = page.getByLabel('Password', { exact: true });
  await expect(username).toBeEnabled({ timeout: 30000 });
  await username.focus();
  await page.keyboard.type('test_player');
  await password.focus();
  await page.keyboard.type('example-password');
  await page.getByRole('button', { name: 'Show password' }).focus();
  await page.keyboard.press('Enter');
  await expect(password).toHaveAttribute('type', 'text');
  await page.getByRole('button', { name: 'Hide password' }).press('Enter');
  await expect(password).toHaveAttribute('type', 'password');
});

test('game feedback updates existing live regions during keyboard play', async ({ context, page }) => {
  await launchFixture(context, page);
  await page.goto('/quiz');
  const quizStatus = page.locator('[data-game-announcement]');
  await expect(quizStatus).toHaveAttribute('role', 'status');
  await expect(quizStatus).toHaveText('');
  const quizRegion = await quizStatus.elementHandle();
  await page.getByRole('button', { name: /Correct choice/ }).press('Enter');
  await expect(quizStatus).toContainText('Correct!');
  await expect(quizStatus).toContainText('Review the Scripture reference.');
  expect(await quizRegion?.evaluate(node => node.isConnected)).toBe(true);

  await page.goto('/matching');
  const matchStatus = page.locator('[data-game-announcement]');
  await expect(matchStatus).toHaveText('Select one item from each column.');
  const matchRegion = await matchStatus.elementHandle();
  await page.getByTestId('match-left').first().press('Enter');
  await page.getByTestId('match-right').nth(1).press('Enter');
  await expect(matchStatus).toContainText('Not quite. Try another pair.');
  await page.getByTestId('match-left').first().press('Enter');
  await page.getByTestId('match-right').first().press('Enter');
  await expect(matchStatus).toContainText('Matched!');
  await expect(matchStatus).toContainText('Related Bible concepts.');
  expect(await matchRegion?.evaluate(node => node.isConnected)).toBe(true);
});

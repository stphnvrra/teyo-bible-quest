import { test, expect } from '@playwright/test';
import { launchFixture } from './launch-fixture';

test('quiz answer and save dialog use the launch loading and copy', async ({ context, page }) => {
  await launchFixture(context, page);
  let release!: () => void;
  const gate = new Promise<void>(resolve => { release = resolve; });
  await page.route('**/api/quiz', async route => {
    await gate;
    await route.fallback();
  });
  await page.goto('/quiz');
  await expect(page.getByRole('heading', { name: 'Bible question 1' })).toBeVisible();
  await page.getByTestId('quiz-answer').first().click();
  const status = page.getByRole('status').filter({ hasText: 'Checking your answer…' });
  try {
    await expect(status).toBeVisible();
    const dots = status.locator('[aria-hidden=true] > span');
    await expect(dots).toHaveCount(5);
    expect(await status.locator('[aria-hidden=true]').evaluate(el => parseFloat(getComputedStyle(el).marginTop))).toBeGreaterThan(0);
    expect(await dots.first().evaluate(el => getComputedStyle(el).animationName)).not.toBe('none');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    expect(await dots.first().evaluate(el => getComputedStyle(el).animationName)).toBe('none');
  } finally { release(); }
  await expect(page.getByText('Correct!', { exact: true })).toBeVisible();
  await page.getByRole('link', { name: 'Back to dashboard' }).click();
  const dialog = page.getByRole('dialog', { name: 'Save and exit?' });
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText('Confirmed progress is saved');
  await expect(dialog).not.toContainText(/Level \d|Question \d/);
  await page.keyboard.press('Escape');
  await expect(dialog).not.toBeVisible();
});

test('landing hero shows a wave while checking the player', async ({ page }) => {
  let release!: () => void;
  const gate = new Promise<void>(resolve => { release = resolve; });
  await page.route('**/api/landing/player', async route => {
    await gate;
    await route.fulfill({ json: { player: null } });
  });
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  try {
    const status = page.getByRole('status').filter({ hasText: 'Checking your journey…' }).first();
    await expect(status).toBeVisible();
    await expect(status.locator('[aria-hidden=true] > span')).toHaveCount(5);
    expect(await status.locator('[aria-hidden=true]').evaluate(el => parseFloat(getComputedStyle(el).marginTop))).toBeGreaterThan(0);
  } finally { release(); }
  await expect(page.getByRole('link', { name: 'Start Playing' }).first()).toBeVisible();
});

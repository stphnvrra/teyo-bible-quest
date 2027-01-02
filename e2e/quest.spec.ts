import { test, expect, type BrowserContext, type Page } from '@playwright/test';
import { session, user } from './fixture.cjs';

const origin = 'http://127.0.0.1:3210';
const attempt = '22222222-2222-4222-8222-222222222222';
const matchAttempt = '77777777-7777-4777-8777-777777777777';
const questions = [
  { id: '33333333-3333-4333-8333-333333333333', type: 'multiple_choice', question: 'Who built the ark?', options: [{ id: 'a', text: 'Noah' }, { id: 'b', text: 'Moses' }] },
  { id: '44444444-4444-4444-8444-444444444444', type: 'multiple_choice', question: 'Who led Israel?', options: [{ id: 'a', text: 'Moses' }, { id: 'b', text: 'Noah' }] },
];
const leftItems = [{ id: '55555555-5555-4555-8555-555555555555', text: 'Noah' }];
const rightItems = [{ id: '66666666-6666-4666-8666-666666666666', text: 'Ark' }];

async function authenticate(context: BrowserContext) {
  const cookie = 'base64-' + Buffer.from(JSON.stringify(session())).toString('base64url');
  await context.addCookies([{ name: 'sb-127-auth-token', value: cookie, url: origin }]);
}

async function fixtureApi(page: Page, delay = 0, interruptFirstAnswer = false) {
  const answers: Record<string, { selected: string; feedback: object }> = {};
  const matches: Record<string, string> = {};
  let interrupted = false;
  const stats = { totalXp: 100, level: 1, currentStreak: 0, longestStreak: 0, totalQuizzes: 0, totalCorrect: 0, totalQuestions: 0, accuracy: 0 };
  const profile = { id: user.id, username: 'test_player', displayName: 'Test Player', avatarUrl: null, createdAt: user.created_at };
  const overview = { modes: ['quiz', 'matching', 'daily_challenge', 'practice_mistakes'].map(mode => ({ mode, level: 1, allCompleted: false, lastFailed: false })),
    attempts: [] as { sessionId: string; mode: string; level: number; answered: number; total: number; updatedAt: string }[], lastCompletedMode: null };
  const quiz = () => ({ kind: 'quiz', mode: 'quiz', level: 1, sessionId: attempt, questions, totalQuestions: 2, totalXp: stats.totalXp, savedAnswers: answers });
  const matching = () => ({ kind: 'matching', level: 1, sessionId: matchAttempt, session: { totalPairs: 1 }, leftItems, rightItems, matches, totalXp: stats.totalXp });
  await page.route('**/api/**', async route => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.pathname.startsWith('/api/auth/')) { await route.continue(); return; }
    if (delay) await new Promise(resolve => setTimeout(resolve, delay));
    const body = request.postDataJSON() || {};
    let result: unknown;
    if (url.pathname === '/api/user') result = { success: true, data: { profile, stats, levelProgress: { currentLevel: 1, currentXp: stats.totalXp, xpForNextLevel: 200, xpProgressInLevel: 0, progressPercent: 0 }, recentActivity: { quizzes: [], matching: [] }, achievements: [], dailyChallengeHistory: [] } };
    else if (url.pathname === '/api/landing/player') result = { player: { name: 'Test Player', overview, dailyCompleted: false } };
    else if (url.pathname === '/api/attempts' && request.method() === 'GET') result = { success: true, data: overview };
    else if (url.pathname === '/api/attempts') result = { success: true, data: body.sessionId === matchAttempt ? matching() : quiz() };
    else if (url.pathname === '/api/quests') result = { success: true, data: [] };
    else if (url.pathname === '/api/leaderboard') result = { success: true, data: [], meta: { total: 0, hasMore: false, offset: 0, limit: 20 } };
    else if (url.pathname === '/api/user/history') result = { success: true, data: [], meta: { total: 0, hasMore: false } };
    else if (url.pathname === '/api/quiz/preload') result = { success: true, data: quiz() };
    else if (url.pathname === '/api/matching/preload') result = { success: true, data: matching() };
    else if (url.pathname === '/api/quiz' && body.complete) {
      overview.attempts = overview.attempts.filter(a => a.sessionId !== attempt);
      result = { success: true, data: { correctAnswers: 2, totalQuestions: 2, xpEarned: 20, totalXp: stats.totalXp, passed: true, nextLevel: 2, unlockedLevel: 2 } };
    }
    else if (url.pathname === '/api/quiz') {
      const feedback = { isCorrect: body.selectedOptionId === 'a', correctAnswerId: 'a', explanation: 'The answer is correct.', scriptureReference: 'Genesis 6', xpEarned: 10, totalXp: 110 };
      if (!answers[body.questionId]) stats.totalXp += 10;
      answers[body.questionId] = { selected: body.selectedOptionId, feedback };
      overview.attempts = [{ sessionId: attempt, mode: 'quiz', level: 1, answered: Object.keys(answers).length, total: 2, updatedAt: new Date().toISOString() }];
      if (interruptFirstAnswer && !interrupted) {
        interrupted = true;
        await route.abort('failed');
        return;
      }
      result = { success: true, data: { ...feedback, totalXp: stats.totalXp } };
    } else if (url.pathname === '/api/matching' && body.complete) {
      overview.attempts = overview.attempts.filter(a => a.sessionId !== matchAttempt);
      result = { success: true, data: { score: 100, pairsMatched: 1, totalPairs: 1, xpEarned: 10, passed: true, nextLevel: 2, totalXp: stats.totalXp } };
    }
    else if (url.pathname === '/api/matching') {
      if (!matches[body.leftId]) stats.totalXp += 10;
      matches[body.leftId] = body.rightId;
      overview.attempts = [{ sessionId: matchAttempt, mode: 'matching', level: 1, answered: Object.keys(matches).length, total: 1, updatedAt: new Date().toISOString() }];
      result = { success: true, data: { matched: true, xpEarned: 10, totalXp: stats.totalXp } };
    } else { await route.fulfill({ status: 404, json: { success: false } }); return; }
    await route.fulfill({ json: result });
  });
  return { stats, answers, matches };
}

test('protected routes restore and fit mobile, tablet and desktop', async ({ browser }) => {
  test.setTimeout(180000);
  for (const width of [390, 768, 1440]) {
    const context = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion: 'reduce' });
    await authenticate(context);
    const page = await context.newPage();
    await fixtureApi(page, 100);
    const routes: [string, RegExp][] = [
      ['/dashboard', /Welcome back, Test Player/], ['/quiz?level=1', /Who built the ark/],
      ['/matching?level=1', /Connect the related items/], ['/daily', /Daily Challenge/],
      ['/quiz?mode=practice_mistakes', /Who built the ark/], ['/leaderboard', /Leaderboard/],
      ['/achievements', /Achievements/], ['/history', /History/], ['/settings', /Settings/],
    ];
    for (const [path, heading] of routes) {
      await page.goto(path);
      await expect(page.getByRole('heading', { name: heading }).first()).toBeVisible();
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      await page.reload();
      await expect(page.getByRole('heading', { name: heading }).first()).toBeVisible();
      if (path === '/dashboard' && process.env.TEYO_CAPTURE === '1') {
        await expect(page.getByText(/Welcome back, Test Player/)).toBeVisible();
        await page.screenshot({ path: `docs/screenshots/storage-feedback-audit/dashboard-${width}.png` });
      }
    }
    await page.goto('/history');
    await page.goto('/settings');
    await page.goBack({ waitUntil: 'commit' });
    await expect(page).toHaveURL(/history/);
    await page.goForward({ waitUntil: 'commit' });
    await expect(page).toHaveURL(/settings/);
    await context.close();
  }
});

test('quiz and matching save, resume and finish without awarding twice', async ({ context, page }) => {
  await authenticate(context);
  await fixtureApi(page);
  await page.goto('/quiz?level=1');
  await page.getByRole('button', { name: /Noah/ }).click();
  await expect(page.getByRole('heading', { name: 'Correct!' })).toBeVisible();
  await page.goto('/dashboard');
  await page.getByRole('link', { name: 'Resume' }).first().click();
  await expect(page.getByRole('heading', { name: 'Correct!' })).toBeVisible();
  await page.getByTestId('quiz-next').click();
  await page.getByRole('button', { name: /Moses/ }).click();
  await page.getByTestId('quiz-next').click();
  await expect(page.getByText('Level 1 Complete')).toBeVisible();
  await expect(page.getByText('Level 2 available')).toBeVisible();
  await page.goto('/matching?level=1');
  await page.getByTestId('match-left').first().click();
  await page.getByTestId('match-right').first().click();
  await expect(page.getByText(/Matched!/)).toBeVisible();
  await page.goto('/dashboard');
  await page.getByRole('link', { name: 'Resume' }).first().click();
  await expect(page.getByTestId('match-left').first()).toBeDisabled();
  await page.getByRole('button', { name: 'Finish game' }).click();
  await expect(page.getByText('Level 1 Complete')).toBeVisible();
});

test('offline feedback, failed request retry and expired session', async ({ context, page }) => {
  await authenticate(context);
  await fixtureApi(page);
  await page.goto('/dashboard');
  await expect(page.getByText(/Welcome back, Test Player/)).toBeVisible();
  await context.setOffline(true);
  await expect(page.getByRole('status').filter({ hasText: 'You’re offline' })).toBeVisible();
  await context.setOffline(false);
  await expect(page.getByRole('status').filter({ hasText: 'Connection restored' })).toBeVisible();
  await page.route('**/api/attempts', route => route.fulfill({ status: 503, json: { success: false } }));
  await page.reload();
  await expect(page.getByRole('alert').filter({ hasText: 'Could not load saved games' })).toBeVisible();
  await page.unroute('**/api/attempts');
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.getByRole('link', { name: 'Play Level 1' }).first()).toBeVisible();
  await context.clearCookies();
  await page.reload();
  await expect(page).toHaveURL(/\/login/);
});

test('a lost answer response can be retried without a second reward', async ({ context, page }) => {
  await authenticate(context);
  const fixture = await fixtureApi(page, 0, true);
  await page.goto('/quiz?level=1');
  await page.getByRole('button', { name: /Noah/ }).click();
  await page.getByRole('button', { name: 'Retry saving answer' }).click();
  await expect(page.getByRole('heading', { name: 'Correct!' })).toBeVisible();
  expect(fixture.stats.totalXp).toBe(110);
  expect(Object.keys(fixture.answers)).toHaveLength(1);
});

test('login, cross-tab preferences and logout use the isolated identity', async ({ context, page }) => {
  await fixtureApi(page);
  await page.goto('/login');
  await page.getByLabel('Username').fill('test_player');
  await page.getByLabel('Password', { exact: true }).fill('fixture123');
  await page.getByRole('button', { name: 'Log In' }).click();
  await expect(page).toHaveURL(/dashboard/);
  await expect(page.getByText(/Welcome back, Test Player/)).toBeVisible();
  const other = await context.newPage();
  await fixtureApi(other);
  await other.goto('/settings');
  await other.getByRole('button', { name: 'Sound' }).click();
  await other.getByLabel('Reduce motion').check();
  await expect.poll(() => page.locator('html').getAttribute('data-motion')).toBe('off');
  await page.getByRole('button', { name: 'Log out' }).first().click();
  await expect(other).toHaveURL(/login/);
  await other.close();
});

test('public pages and browser history remain usable', async ({ page }) => {
  for (const path of ['/', '/login', '/register']) {
    await page.goto(path);
    await expect(page.locator('main').first()).toBeVisible();
    await page.reload();
    await expect(page.locator('main').first()).toBeVisible();
  }
  await page.goBack();
  await expect(page).toHaveURL(/login/);
});

test('registration validates each step with a local account fixture', async ({ page }) => {
  await page.route('**/api/auth/username', route => route.fulfill({ json: { available: true } }));
  await page.route('**/api/auth/register', route => route.fulfill({ json: { success: true } }));
  await page.goto('/register');
  await page.getByRole('button', { name: 'Start Journey' }).click();
  await page.getByRole('button', { name: 'Continue' }).click();
  await page.getByRole('button', { name: 'Create Profile' }).click();
  await expect(page.getByRole('heading', { name: 'Create your player' })).toBeVisible();
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(page.getByRole('alert').filter({ hasText: 'full name' })).toBeVisible();
  await page.getByLabel('Full Name').fill('Test Player');
  await page.getByLabel('Username').fill('test_player');
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(page.getByRole('heading', { name: 'Secure your account' })).toBeVisible();
  await page.getByLabel('Password', { exact: true }).fill('password');
  await page.getByLabel('Confirm Password', { exact: true }).fill('password');
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(page.getByRole('heading', { name: 'Add a profile photo' })).toBeVisible();
  await page.getByRole('button', { name: 'Create Account' }).click();
  await expect(page.getByRole('heading', { name: 'Your Journey Begins' })).toBeVisible();
});

test('responsive layouts and loading feedback remain accessible', async ({ context, page }) => {
  await authenticate(context);
  await fixtureApi(page, 1500);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/dashboard');
  const loading = page.getByRole('status').filter({ hasText: 'Preparing your quest' });
  await expect(loading).toBeVisible();
  if (process.env.TEYO_CAPTURE === '1') await page.screenshot({ path: 'docs/screenshots/storage-feedback-audit/loading-mobile.png' });
  await expect(page.getByText(/Welcome back, Test Player/)).toBeVisible();
  await context.setOffline(true);
  await expect(page.getByRole('status').filter({ hasText: 'You’re offline' })).toBeVisible();
  if (process.env.TEYO_CAPTURE === '1') await page.screenshot({ path: 'docs/screenshots/storage-feedback-audit/offline-dashboard-mobile.png' });
  await context.setOffline(false);
  for (const width of [320, 430, 1024, 1280, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
});

test('settings skeleton and controls work across screen sizes', async ({ browser, request }) => {
  test.setTimeout(120000);
  for (const width of [390, 768, 1440]) {
    const context = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion: 'reduce' });
    await authenticate(context);
    const page = await context.newPage();
    await fixtureApi(page);
    let release!: () => void;
    const gate = new Promise<void>(resolve => { release = resolve; });
    await page.route('**/api/user', async route => { await gate; await route.fallback(); });
    await page.goto('/settings');
    const loader = page.locator('[aria-busy=true]').first();
    try {
      await expect(loader).toBeVisible();
      await expect(page.getByRole('status').filter({ hasText: 'Loading settings…' })).toBeAttached();
      const box = await loader.boundingBox();
      expect(box).not.toBeNull();
      expect(box!.x).toBeGreaterThanOrEqual(0);
      expect(box!.x + box!.width).toBeLessThanOrEqual(width + 1);
    } finally { release(); }
    await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible();
    await expect(page.getByRole('region', { name: 'Player summary' })).toBeVisible();
    if (process.env.TEYO_CAPTURE_SETTINGS === '1') await page.screenshot({ path: `/private/tmp/teyo-settings-${width}.png` });
    await expect(page.getByRole('button', { name: 'Account', exact: true })).toHaveCount(0);
    await page.getByRole('button', { name: 'Security', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Change Password' })).toBeVisible();
    await expect(page.getByText('Two-Factor Authentication')).toHaveCount(0);
    await page.getByRole('button', { name: 'Sound', exact: true }).click();
    await expect(page.getByRole('switch', { name: 'Sound effects' })).toBeVisible();
    if (process.env.TEYO_CAPTURE_SETTINGS === '1') await page.screenshot({ path: `/private/tmp/teyo-sound-${width}.png` });
    await expect(page.getByRole('slider', { name: 'Music volume' })).toBeVisible();
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    const background = await page.evaluate(() => getComputedStyle(document.body).backgroundImage);
    expect(background).toContain('quest-parchment');
    await context.close();
  }
  const response = await request.delete('/api/user/profile');
  expect(response.status()).toBe(405);
});

test('authenticated page backdrops are translucent and controls remain solid', async ({ browser }) => {
  test.setTimeout(180000);
  for (const width of [390, 1024]) {
    const context = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion: 'reduce' });
    await authenticate(context);
    const page = await context.newPage();
    await fixtureApi(page);
    for (const [path, heading] of [
      ['/dashboard', 'Welcome back, Test Player'], ['/daily', 'Daily Challenge'],
      ['/achievements', 'Achievements'], ['/leaderboard', 'Leaderboard'],
      ['/history', 'History'], ['/settings', 'Settings'],
    ]) {
      await page.goto(path);
      await expect(page.getByRole('heading', { name: heading, exact: false }).first()).toBeVisible();
      const container = page.locator('main.page-container').last();
      await expect(container).toHaveCSS('background-color', 'rgba(255, 249, 233, 0.12)');
      if (path === '/dashboard') {
        await expect(page.locator('[data-dashboard] > header')).toHaveCSS('background-color', 'rgb(255, 252, 244)');
        await expect(page.locator('[data-mode="quiz"]').first()).toHaveCSS('background-color', 'rgb(255, 252, 244)');
        const navigation = page.locator(width < 768 ? '.ui-bottom-nav' : '.ui-sidebar').last();
        await expect(navigation).toHaveCSS('background-color', 'rgb(255, 249, 233)');
      }
      if (path === '/dashboard' && process.env.TEYO_CAPTURE_SETTINGS === '1') {
        await page.screenshot({ path: `/private/tmp/teyo-glass-dashboard-${width}.png` });
      }
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    }
    for (const path of ['/quiz?level=1', '/matching?level=1']) {
      await page.goto(path);
      await expect(page.locator('[data-play-frame]')).toBeVisible();
      await expect.poll(() => page.locator('[data-play-frame]').evaluate(el => getComputedStyle(el, '::before').backgroundImage))
        .toContain('jerusalem-');
    }
    await context.close();
  }
  const page = await browser.newPage();
  await page.goto('/login');
  await expect(page.getByRole('heading', { name: /log in/i }).first()).toBeVisible();
  await expect.poll(() => page.locator('main').evaluate(el => getComputedStyle(el, '::before').backgroundImage))
    .toContain('login-galilee-');
  await page.close();
});

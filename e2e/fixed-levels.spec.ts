import { test, expect, type BrowserContext, type Page } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
import { session, user } from './fixture.cjs';

const origin = 'http://127.0.0.1:3210';
const capture = process.env.TEYO_CAPTURE_FIXED_LEVELS === '1';
const screenshotDir = 'docs/screenshots/fixed-levels';
const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const questionContent = [
  ['Who built the ark?', 'Noah', 'Moses'],
  ['Who led the Israelites out of Egypt?', 'Moses', 'David'],
  ['Which shepherd fought Goliath?', 'David', 'Solomon'],
  ['Who was thrown into the lions’ den?', 'Daniel', 'Joseph'],
  ['Who was swallowed by a great fish?', 'Jonah', 'Isaiah'],
  ['Which book opens the Bible?', 'Genesis', 'Exodus'],
  ['Where was Jesus born?', 'Bethlehem', 'Nazareth'],
  ['Who was the mother of Jesus?', 'Mary', 'Martha'],
  ['Who baptized Jesus?', 'John the Baptist', 'Peter'],
  ['Which book follows Matthew?', 'Mark', 'Luke'],
];
const questions = questionContent.map(([question, right, wrong], i) => ({
  id: id(i + 1), type: 'multiple_choice', question,
  options: [{ id: 'right', text: right }, { id: 'wrong', text: wrong }],
}));
const levelTwoQuestions = [
  ['Who interpreted Pharaoh’s dreams?', 'Joseph', 'Moses'],
  ['Who crossed the Jordan with Israel?', 'Joshua', 'Aaron'],
  ['Who built the first temple in Jerusalem?', 'Solomon', 'Saul'],
  ['Who became queen of Persia?', 'Esther', 'Ruth'],
  ['Who rebuilt the walls of Jerusalem?', 'Nehemiah', 'Ezra'],
  ['Who was Ruth’s mother-in-law?', 'Naomi', 'Sarah'],
  ['Who wrote many of the Psalms?', 'David', 'Joshua'],
  ['Who climbed a tree to see Jesus?', 'Zacchaeus', 'Nicodemus'],
  ['Who was called from a burning bush?', 'Moses', 'Aaron'],
  ['Who denied Jesus three times?', 'Peter', 'Andrew'],
].map(([question, right, wrong], i) => ({
  id: id(301 + i), type: 'multiple_choice', question,
  options: [{ id: 'right', text: right }, { id: 'wrong', text: wrong }],
}));
const leftItems = ['Noah', 'Moses', 'David', 'Daniel', 'Jonah', 'Abraham'].map((text, i) => ({ id: id(101 + i), text }));
const rightItems = ['Built the ark', 'Led Israel out of Egypt', 'Fought Goliath', 'Was placed in the lions’ den', 'Was swallowed by a great fish', 'Was called to leave his homeland'].map((text, i) => ({ id: id(201 + i), text }));
type Answer = { selected: string; feedback: { isCorrect: boolean; correctAnswerId: string; explanation: string; scriptureReference: string; xpEarned: number; totalXp: number } };
type Attempt = { sessionId: string; mode: 'quiz' | 'matching'; level: number; answers: Record<string, Answer>; matches: Record<string, string>; completed: boolean };

async function authenticate(context: BrowserContext) {
  await context.addCookies([{ name: 'sb-127-auth-token', value: 'base64-' + Buffer.from(JSON.stringify(session())).toString('base64url'), url: origin }]);
}

async function fixedApi(page: Page) {
  const attempts: Attempt[] = [];
  const levels = { quiz: 1, matching: 1 };
  const failed = { quiz: false, matching: false };
  let xp = 0;
  let lastCompletedMode: 'quiz' | 'matching' | null = null;
  let lastCompletedAt: string | null = null;
  const profile = { id: user.id, username: 'test_player', displayName: 'Test Player', avatarUrl: null, createdAt: user.created_at };
  function overview() {
    return {
      modes: (['quiz', 'matching'] as const).map(mode => ({ mode, level: levels[mode], allCompleted: false, lastFailed: failed[mode], itemCount: mode === 'quiz' ? 10 : 6 })),
      attempts: attempts.filter(a => !a.completed).map(a => ({
        sessionId: a.sessionId, mode: a.mode, level: a.level,
        answered: Object.keys(a.mode === 'quiz' ? a.answers : a.matches).length,
        total: a.mode === 'quiz' ? 10 : 6, updatedAt: '2026-01-02T00:00:00Z',
      })),
      lastCompletedMode, lastCompletedAt,
    };
  }
  function start(mode: 'quiz' | 'matching', level: number) {
    const a: Attempt = { sessionId: id(1000 + attempts.length), mode, level, answers: {}, matches: {}, completed: false };
    attempts.push(a);
    return a;
  }
  function payload(a: Attempt) {
    return a.mode === 'quiz'
      ? { kind: 'quiz', mode: 'quiz', level: a.level, sessionId: a.sessionId, questions: a.level === 1 ? questions : levelTwoQuestions, totalQuestions: 10, totalXp: xp, savedAnswers: a.answers }
      : { kind: 'matching', level: a.level, sessionId: a.sessionId, session: { totalPairs: 6 }, leftItems, rightItems, matches: a.matches, totalXp: xp };
  }
  await page.route('**/api/**', async route => {
    const req = route.request();
    const path = new URL(req.url()).pathname;
    if (path.startsWith('/api/auth/')) { await route.continue(); return; }
    const body = req.postDataJSON() || {};
    let data: unknown;
    if (path === '/api/user') data = {
      profile, stats: { totalXp: xp, level: 1, currentStreak: 0, longestStreak: 0, totalQuizzes: 0, totalCorrect: 0, totalQuestions: 0, accuracy: 0 },
      levelProgress: { currentLevel: 1, currentXp: xp, xpForNextLevel: 100, xpProgressInLevel: 0, progressPercent: 0 },
      recentActivity: { quizzes: [], matching: [] }, achievements: [],
    };
    else if (path === '/api/attempts' && req.method() === 'GET') data = overview();
    else if (path === '/api/attempts') data = payload(attempts.find(a => a.sessionId === body.sessionId)!);
    else if (path === '/api/quiz/preload' || path === '/api/matching/preload') {
      data = { ...payload(start(path.includes('matching') ? 'matching' : 'quiz', Number(body.level || 1))), ...(body.mode && { mode: body.mode }) };
    } else if (path === '/api/quiz' || path === '/api/matching') {
      const a = attempts.find(item => item.sessionId === body.sessionId)!;
      if (body.complete) {
        const correct = a.mode === 'quiz' ? Object.values(a.answers).filter(v => v.feedback.isCorrect).length : Object.keys(a.matches).length;
        const total = a.mode === 'quiz' ? 10 : 6;
        const passed = a.mode === 'quiz' ? correct >= 8 : correct === 6;
        a.completed = true;
        failed[a.mode] = !passed;
        if (passed) levels[a.mode] = Math.max(levels[a.mode], a.level + 1);
        lastCompletedMode = a.mode;
        lastCompletedAt = '2026-01-03T00:00:00Z';
        data = { correctAnswers: correct, totalQuestions: total, pairsMatched: correct, totalPairs: total,
          score: Math.round(correct / total * 100), xpEarned: correct * 10, passed, nextLevel: passed ? a.level + 1 : null, totalXp: xp };
      } else if (a.mode === 'quiz') {
        const correct = body.selectedOptionId === 'right';
        if (!a.answers[body.questionId] && correct) xp += 10;
        const feedback = { isCorrect: correct, correctAnswerId: 'right', explanation: 'Review the Scripture reference.',
          scriptureReference: 'Genesis 1', xpEarned: correct ? 10 : 0, totalXp: xp };
        a.answers[body.questionId] = { selected: body.selectedOptionId, feedback };
        data = feedback;
      } else {
        const correct = leftItems.findIndex(v => v.id === body.leftId) === rightItems.findIndex(v => v.id === body.rightId);
        if (correct && !a.matches[body.leftId]) { a.matches[body.leftId] = body.rightId; xp += 10; }
        data = { matched: correct, xpEarned: correct ? 10 : 0, totalXp: xp, explanation: 'A related Bible pair.', reference: 'Genesis 1' };
      }
    } else data = [];
    await route.fulfill({ json: { success: true, data } });
  });
  return { attempts, levels };
}

async function save(page: Page, name: string) {
  if (!capture) return;
  await mkdir(screenshotDir, { recursive: true });
  await page.screenshot({ path: `${screenshotDir}/${name}.png`, animations: 'disabled' });
}

async function answerQuiz(page: Page, from: number, correctCount: number) {
  for (let i = from; i < 10; i++) {
    await expect(page.getByRole('heading', { name: questions[i].question })).toBeVisible();
    await page.getByTestId('quiz-answer').nth(i < correctCount ? 0 : 1).click();
    await expect(page.getByRole('heading', { name: i < correctCount ? 'Correct!' : 'Keep Learning' })).toBeVisible();
    await page.clock.fastForward(3100);
    await page.getByTestId('quiz-next').click();
  }
}

test('fixed quiz failure, retry, resume and next level', async ({ context, page }) => {
  test.setTimeout(180000);
  await authenticate(context);
  const fixture = await fixedApi(page);
  await page.clock.install();
  await page.goto('/dashboard');
  await expect(page.locator('[data-mode="quiz"]')).toContainText('10 questions');
  await save(page, 'dashboard-desktop');
  await page.locator('[data-mode="quiz"]').click();
  await expect(page.getByRole('heading', { name: questions[0].question })).toBeVisible({ timeout: 30000 });
  await save(page, 'quiz-gameplay-desktop');
  await page.setViewportSize({ width: 390, height: 844 });
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await save(page, 'quiz-gameplay-mobile');
  await page.setViewportSize({ width: 1280, height: 720 });
  await answerQuiz(page, 0, 6);
  await expect(page.getByRole('heading', { name: 'Practice Complete' })).toBeVisible();
  await save(page, 'quiz-failed');
  await page.getByRole('button', { name: /Retry Level 1/ }).click();
  await expect(page.getByRole('heading', { name: questions[0].question })).toBeVisible();
  expect(fixture.attempts).toHaveLength(2);
  expect(fixture.attempts[0].completed).toBe(true);
  for (let i = 0; i < 5; i++) {
    await page.getByTestId('quiz-answer').first().click();
    await expect(page.getByRole('heading', { name: 'Correct!' })).toBeVisible();
    await page.clock.fastForward(3100);
    await page.getByTestId('quiz-next').click();
  }
  await page.goto('/dashboard');
  await expect(page.locator('[data-mode="quiz"]')).toContainText('Question 6/10');
  await expect(page.locator('[data-mode="quiz"]').getByRole('progressbar')).toHaveAttribute('aria-valuenow', '5');
  await page.locator('[data-mode="quiz"]').click();
  await expect(page.getByRole('heading', { name: questions[5].question })).toBeVisible();
  await save(page, 'quiz-resume');
  await answerQuiz(page, 5, 9);
  await expect(page.getByRole('heading', { name: 'Level 1 Complete' })).toBeVisible();
  await save(page, 'quiz-passed');
  await page.getByRole('link', { name: /Continue to Level 2/ }).click();
  await expect(page.getByRole('heading', { name: levelTwoQuestions[0].question })).toBeVisible();
  expect(fixture.levels).toEqual({ quiz: 2, matching: 1 });
  expect(fixture.attempts.at(-1)?.level).toBe(2);
});

test('matching resumes the same board and layouts fit mobile and tablet', async ({ context, page }) => {
  test.setTimeout(180000);
  await authenticate(context);
  const fixture = await fixedApi(page);
  for (const width of [390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/dashboard');
    await expect(page.locator('[data-mode="matching"]')).toContainText('6 pairs');
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await save(page, `dashboard-${width}`);
  }
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.locator('[data-mode="matching"]').click();
  await expect(page.getByRole('group', { name: 'First list' }).getByRole('button')).toHaveCount(6);
  await save(page, 'matching-desktop');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole('group', { name: 'First list' }).getByRole('button').nth(0).click();
  await page.getByRole('group', { name: 'Second list' }).getByRole('button').nth(0).click();
  await expect(page.getByRole('group', { name: 'First list' }).getByRole('button').nth(0)).toBeDisabled();
  await save(page, 'matching-mobile');
  await page.goto('/dashboard');
  await expect(page.locator('[data-mode="matching"]')).toContainText('1/6 pairs matched');
  await page.locator('[data-mode="matching"]').click();
  await expect(page.getByRole('group', { name: 'First list' }).getByRole('button').nth(0)).toBeDisabled();
  for (let i = 1; i < 6; i++) {
    await page.getByRole('group', { name: 'First list' }).getByRole('button').nth(i).click();
    await page.getByRole('group', { name: 'Second list' }).getByRole('button').nth(i).click();
    await expect(page.getByRole('group', { name: 'First list' }).getByRole('button').nth(i)).toBeDisabled();
  }
  await page.getByRole('button', { name: 'Finish game' }).click();
  await expect(page.getByRole('heading', { name: 'Level 1 Complete' })).toBeVisible();
  await page.getByRole('link', { name: /Continue to Level 2/ }).click();
  await expect(page.getByRole('group', { name: 'First list' }).getByRole('button')).toHaveCount(6);
  expect(fixture.levels).toEqual({ quiz: 1, matching: 2 });
});

test('game feedback and results fit all screen sizes and modes', async ({ context, page }) => {
  test.setTimeout(180000);
  await authenticate(context);
  await fixedApi(page);
  await page.clock.install();
  const captureDir = 'docs/screenshots/game-results';
  async function captureUi(name: string) {
    if (process.env.TEYO_CAPTURE_GAME_UI !== '1') return;
    await mkdir(captureDir, { recursive: true });
    await page.screenshot({ path: `${captureDir}/${name}.png`, animations: 'disabled' });
  }
  await page.goto('/quiz?mode=quiz&level=1');
  for (const width of [390, 531, 768, 1280]) {
    await page.setViewportSize({ width, height: 951 });
    await expect.poll(() => page.locator('[data-play-frame]').evaluate(el => getComputedStyle(el, '::before').backgroundImage))
      .toContain(`jerusalem-${width <= 767 ? 'mobile' : width <= 1199 ? 'tablet' : 'desktop'}.webp`);
    const panel = await page.getByRole('group', { name: 'Answer choices' }).locator('..').boundingBox();
    expect(panel).not.toBeNull();
    expect(Math.abs(panel!.x + panel!.width / 2 - width / 2)).toBeLessThan(3);
    await captureUi(`quiz-playing-${width}`);
  }
  await page.getByTestId('quiz-answer').first().click();
  await expect(page.getByRole('heading', { name: 'Correct!' })).toBeVisible();
  for (const width of [390, 768, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    const badge = await page.getByLabel('Bible Trivia, Level 1').boundingBox();
    expect(badge).not.toBeNull();
    expect(Math.abs(badge!.x + badge!.width / 2 - width / 2)).toBeLessThan(3);
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await captureUi(`trivia-feedback-${width}`);
  }
  await page.clock.fastForward(3100);
  await page.getByTestId('quiz-next').click();
  await answerQuiz(page, 1, 6);
  await expect(page.getByRole('heading', { name: 'Practice Complete' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Back to dashboard' })).toHaveCount(0);
  for (const width of [320, 704, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    const card = await page.locator('[data-quiz-results]').boundingBox();
    const primary = await page.getByRole('button', { name: /Retry Level 1/ }).boundingBox();
    const home = await page.getByRole('link', { name: 'Home' }).boundingBox();
    expect(card && primary && home).toBeTruthy();
    expect(Math.abs(card!.x + card!.width / 2 - width / 2)).toBeLessThan(3);
    expect(primary!.height).toBeGreaterThanOrEqual(48);
    if (width <= 720) {
      expect(primary!.y).toBeGreaterThan(home!.y);
      expect(home!.x).toBeGreaterThan(card!.x + card!.width / 2);
    }
    await captureUi(`results-card-${width}`);
  }
  await captureUi('trivia-results-desktop');
  await page.setViewportSize({ width: 390, height: 844 });
  await captureUi('trivia-results-mobile');

  await page.goto('/matching?level=1');
  await expect(page.getByRole('group', { name: 'Choose a list' })).toBeVisible();
  await expect.poll(() => page.locator('[data-play-frame]').evaluate(el => getComputedStyle(el, '::before').backgroundImage)).toContain('jerusalem-mobile.webp');
  await captureUi('matching-playing-mobile');
  await page.getByRole('group', { name: 'Choose a list' }).getByRole('button', { name: 'Second list' }).click();
  await expect(page.getByRole('group', { name: 'Second list' })).toBeVisible();
  await page.getByRole('group', { name: 'Choose a list' }).getByRole('button', { name: 'First list' }).click();
  for (let i = 0; i < 6; i++) {
    await page.getByRole('group', { name: 'First list' }).getByRole('button').nth(i).click();
    await expect(page.getByRole('group', { name: 'Choose a list' }).getByRole('button', { name: 'Second list' })).toHaveAttribute('aria-pressed', 'true');
    await page.getByRole('group', { name: 'Second list' }).getByRole('button').nth(i).click();
    await expect(page.getByTestId('match-left').nth(i)).toBeDisabled();
    if (i === 0) await captureUi('matching-feedback-mobile');
  }
  await page.getByRole('button', { name: 'Finish game' }).click();
  await expect(page.getByRole('heading', { name: 'Level 1 Complete' })).toBeVisible();
  await captureUi('matching-results-mobile');
  await page.getByRole('button', { name: 'Review Answers' }).click();
  await expect(page.getByRole('heading', { name: 'Matched pairs' })).toBeVisible();
  await expect(page.locator('#answer-review article')).toHaveCount(6);
  await expect(page.locator('#answer-review')).toHaveCSS('transition-duration', /0.26s/);
  await page.getByRole('button', { name: 'Review Answers' }).click();
  await expect(page.locator('#answer-review')).toHaveAttribute('inert', '');
  await expect(page.getByRole('heading', { name: 'Matched pairs' })).toHaveCount(0);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(page.locator('#answer-review')).toHaveCSS('transition-duration', '0s');
  await page.getByRole('button', { name: 'Review Answers' }).click();
  await expect(page.getByRole('heading', { name: 'Matched pairs' })).toBeVisible();
  await page.emulateMedia({ reducedMotion: 'no-preference' });

  await page.goto('/quiz?mode=daily_challenge&level=1');
  await answerQuiz(page, 0, 6);
  await expect(page.getByRole('heading', { name: 'Challenge Complete' })).toBeVisible();
  await captureUi('daily-results-mobile');
});

test('finished saved rounds show a responsive recovery card', async ({ context, page }) => {
  await authenticate(context);
  await page.route('**/api/attempts', route => route.fulfill({ status: 409, json: {
    success: false, error: { code: 'ROUND_FINISHED', message: 'This game has already finished.' },
  } }));
  await page.goto(`/quiz?level=1&mode=quiz&attempt=${id(999)}`);
  await expect(page.getByRole('heading', { name: 'Round ended' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Start a new round' })).toHaveAttribute('href', '/quiz?mode=quiz&level=1');
  for (const width of [320, 704, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
  await page.getByRole('link', { name: 'Home' }).click();
  await expect(page).toHaveURL(/\/dashboard/);
});

import { chromium } from '@playwright/test';
import pg from 'pg';
import { mkdirSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const base = process.env.QA_BASE_URL;
if (base !== 'http://127.0.0.1:3320' || !process.env.QA_PG_SOCKET?.startsWith('/') || !process.env.QA_PASSWORD)
  throw new Error('Only the disposable loopback QA stack is permitted.');
const db = new pg.Pool({ host: process.env.QA_PG_SOCKET, database: 'postgres' });
const browser = await chromium.launch({ headless: true });
const results = [];
const errors = [];
let maximumContexts = 0;

async function login(n) {
  const context = await browser.newContext({ baseURL: base, reducedMotion: 'reduce' });
  const username = 'qa' + String(n).padStart(2, '0');
  const response = await context.request.post('/api/auth/login', {
    data: { username, password: process.env.QA_PASSWORD }, headers: { origin: base } });
  const body = await response.json();
  assert.equal(response.status(), 200, 'Login ' + n + ': ' + JSON.stringify(body));
  assert.ok(body.success);
  const identity = await context.request.get('/api/auth/me');
  const me = await identity.json();
  assert.equal(identity.status(), 200);
  assert.equal(me.data.user.username, username, 'Account isolation');
  const claim = () => context.request.post('/api/daily-login', { headers: { origin: base } });
  const first = await claim();
  assert.equal(first.status(), 200);
  const reward = (await first.json()).data;
  assert.equal(reward.claimed, true);
  assert.equal(reward.awardedXp, 10);
  const repeated = await claim();
  assert.equal(repeated.status(), 200);
  assert.equal((await repeated.json()).data.awardedXp, 0);
  const claims = await db.query("SELECT count(*)::int AS n, sum(xp)::int AS xp FROM public.daily_login_claims WHERE user_id=md5('qa-player-' || $1::text)::uuid", [n]);
  assert.deepEqual(claims.rows[0], { n: 1, xp: 10 });
  return { n, context, page: await context.newPage() };
}

async function quiz(page, mode) {
  await page.goto('/quiz?level=1&mode=' + mode);
  const answers = page.getByTestId('quiz-answer');
  await answers.first().waitFor({ state: 'visible', timeout: 60000 });
  let count = 0;
  for (;;) {
    await answers.filter({ hasText: 'Answer A' }).click();
    const next = page.getByTestId('quiz-next');
    await next.waitFor({ state: 'visible' });
    const finish = /finish/i.test(await next.innerText());
    const completion = finish ? page.waitForResponse(r => r.url().endsWith('/api/quiz') && r.request().method() === 'PATCH') : null;
    await next.click(); // The UI enforces a three-second reading interval.
    if (completion) {
      const response = await completion;
      assert.equal(response.status(), 200);
      const { data } = await response.json();
      assert.equal(data.passed, true);
      assert.equal(data.correctAnswers, count + 1);
      assert.ok(data.xpEarned > 0);
    }
    count++;
    if (finish) break;
    assert.ok(count < 51, 'Quiz did not finish');
    await answers.first().waitFor({ state: 'visible' });
  }
  await page.getByRole('heading', { name: /complete|try again/i }).first().waitFor({ timeout: 30000 });
  return count;
}

async function matching(page) {
  await page.goto('/matching?level=1');
  const left = page.getByTestId('match-left');
  const right = page.getByTestId('match-right');
  await left.first().waitFor({ state: 'visible', timeout: 60000 });
  const count = await left.count();
  assert.equal(count, 6);
  for (let i = 0; i < count; i++) {
    const text = await left.nth(i).innerText();
    const number = text.match(/Person (\d+)/)?.[1];
    assert.ok(number, 'Unexpected synthetic pair: ' + text);
    await left.nth(i).click();
    const response = page.waitForResponse(r => r.url().endsWith('/api/matching') && r.request().method() === 'PATCH');
    await right.filter({ hasText: new RegExp('Event ' + number + '$') }).click();
    const saved = await response;
    assert.equal(saved.status(), 200);
    assert.equal((await saved.json()).data.matched, true);
    await left.nth(i).waitFor({ state: 'visible' });
  }
  const completion = page.waitForResponse(r => r.url().endsWith('/api/matching') && r.request().method() === 'PATCH');
  await page.getByRole('button', { name: 'Finish game' }).click();
  const response = await completion;
  assert.equal(response.status(), 200);
  const { data } = await response.json();
  assert.equal(data.passed, true);
  assert.equal(data.pairsMatched, count);
  assert.ok(data.xpEarned > 0);
  await page.getByRole('heading', { name: /complete|try again/i }).first().waitFor({ timeout: 30000 });
  return count;
}

async function navigation(page) {
  for (const route of ['/dashboard', '/history', '/leaderboard', '/settings']) {
    const response = await page.goto(route);
    assert.equal(response.status(), 200, route);
    await page.locator('main').first().waitFor({ state: 'visible', timeout: 60000 });
    await page.waitForTimeout(350);
  }
  return 4;
}

async function scenario(name, first, workflows) {
  const players = [];
  try {
    for (let i = 0; i < 10; i++) players.push(await login(first + i));
    maximumContexts = Math.max(maximumContexts, players.length);
    // Each workflow waits on the same gate after all ten isolated logins.
    let release;
    const gate = new Promise(resolve => { release = resolve; });
    const started = Date.now();
    const work = players.map(async (player, i) => {
      await gate;
      const { page, n } = player;
      const serverErrors = [];
      page.on('response', r => { if (r.status() >= 500) serverErrors.push(r.status() + ' ' + new URL(r.url()).pathname); });
      const kind = workflows[i];
      try {
        const actions = kind === 'matching' ? await matching(page)
          : kind === 'navigation' ? await navigation(page)
          : await quiz(page, kind);
        assert.deepEqual(serverErrors, []);
        if (kind !== 'navigation') {
          const row = (await db.query("SELECT count(*)::int AS n, max(jsonb_array_length(payload))::int AS total, max((SELECT count(*) FROM jsonb_object_keys(progress)))::int AS answered FROM public.game_rounds WHERE user_id=md5('qa-player-' || $1::text)::uuid AND quest_mode=$2 AND finalized", [n, kind])).rows[0];
          assert.equal(row.n, 1, 'Duplicate or missing finalized round for player ' + n);
          assert.equal(row.answered, row.total, 'Lost answers for player ' + n);
          const active = await db.query("SELECT count(*)::int AS n FROM public.game_rounds WHERE user_id=md5('qa-player-' || $1::text)::uuid AND quest_mode=$2 AND NOT finalized", [n, kind]);
          assert.equal(active.rows[0].n, 0, 'Duplicate active round for player ' + n);
          const progression = await db.query("SELECT passed FROM public.quest_progress WHERE user_id=md5('qa-player-' || $1::text)::uuid AND mode=$2 AND level=1", [n, kind]);
          assert.equal(progression.rows[0]?.passed, true, 'Missing level pass for player ' + n);
        }
        return { player: n, kind, actions };
      } catch (error) {
        errors.push({ scenario: name, player: n, kind, error: String(error.message).slice(0, 600) });
        return { player: n, kind, failed: true };
      }
    });
    release();
    const playersResult = await Promise.all(work);
    results.push({ name, contexts: players.length, durationMs: Date.now() - started, players: playersResult });
  } finally { await Promise.all(players.map(p => p.context.close())); }
}
try {
  await scenario('mixed', 1, ['quiz','quiz','quiz','matching','matching','matching','daily_challenge','daily_challenge','practice_mistakes','navigation']);
  await scenario('trivia', 11, Array(10).fill('quiz'));
  await scenario('matching', 21, Array(10).fill('matching'));
} finally {
  await browser.close();
  await db.end();
  mkdirSync('docs/qa/evidence', { recursive: true });
  writeFileSync('docs/qa/evidence/browser-load.json', JSON.stringify({ maximumContexts, results, errors }, null, 2) + '\n');
}
console.log('Browser QA:', JSON.stringify({ maximumContexts, scenarios: results.length, errors }));
if (errors.length) process.exitCode = 1;

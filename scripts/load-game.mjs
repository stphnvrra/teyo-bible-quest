import { chromium } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { performance } from 'node:perf_hooks';

const base = new URL(process.env.GAME_TEST_URL || 'http://127.0.0.1:3000');
if (!['127.0.0.1', 'localhost', '[::1]'].includes(base.hostname)) throw new Error('Only a local game server is allowed.');
if (process.env.CONFIRM_LOCAL_TEST_DATABASE !== '1') throw new Error('Confirm the server uses a disposable database with CONFIRM_LOCAL_TEST_DATABASE=1.');
if (!process.env.GAME_TEST_ACCOUNTS_FILE) throw new Error('Provide a local private JSON file containing ten disposable {username,password} accounts.');
const accounts = JSON.parse(await readFile(process.env.GAME_TEST_ACCOUNTS_FILE, 'utf8'));
if (accounts.length !== 10 || new Set(accounts.map(a => a.username)).size !== 10 || accounts.some(a => !a.username || !a.password)) throw new Error('Exactly ten distinct disposable accounts are required.');

const browser = await chromium.launch();
const samples = [];
const failures = [];
const start = performance.now();
try {
  await Promise.all(accounts.map(async (account, index) => {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await context.newPage();
    const pending = new Map();
    let phase = "login";
    let closing = false;
    page.on('request', req => { if (new URL(req.url()).pathname.startsWith('/api/')) pending.set(req, performance.now()); });
    page.on('requestfinished', async req => {
      if (!pending.has(req)) return;
      const response = await req.response();
      samples.push({ ms: performance.now() - pending.get(req), status: response?.status() ?? 0 });
      pending.delete(req);
    });
    page.on('requestfailed', req => {
      if (pending.has(req)) {
        if (!closing && !/abort|cancel/i.test(req.failure()?.errorText || '')) failures.push({ player: index + 1, kind: 'network', path: new URL(req.url()).pathname });
        pending.delete(req);
      }
    });
    try {
      await page.goto(new URL('/login', base).href);
      await page.getByRole('textbox', { name: /username/i }).fill(account.username);
      await page.locator('input[type=password]').first().fill(account.password);
      await page.getByRole('button', { name: /start playing|log in/i }).click();
      await page.waitForURL('**/dashboard', { timeout: 30000 });
      phase = 'quiz';
      await page.goto(new URL('/quiz', base).href);
      let finished = false;
      for (let n = 0; n < 50; n++) {
        const answer = page.getByTestId('quiz-answer').first();
        await answer.waitFor({ timeout: 20000 });
        await answer.click();
        const next = page.getByTestId('quiz-next').first();
        await next.waitFor({ timeout: 20000 });
        const final = /finish/i.test(await next.innerText());
        await next.click();
        if (final) { finished = true; break; }
      }
      if (!finished) throw new Error('Quiz did not finish');
      await page.getByRole('heading', { name: 'Quiz complete!' }).waitFor({ timeout: 30000 });
      phase = 'matching';
      await page.goto(new URL('/matching', base).href);
      const left = page.getByTestId('match-left');
      const right = page.getByTestId('match-right');
      await left.first().waitFor({ timeout: 20000 });
      for (let i = 0; i < await left.count(); i++) {
        for (let j = 0; j < await right.count(); j++) {
          if (!(await left.nth(i).isEnabled())) break;
          if (!(await right.nth(j).isEnabled())) continue;
          await left.nth(i).click();
          const responsePromise = page.waitForResponse(r => new URL(r.url()).pathname === '/api/matching' && r.request().method() === 'PATCH', { timeout: 20000 });
          await right.nth(j).click();
          const response = await responsePromise;
          const body = await response.json();
          if (!body.success) throw new Error('Match request failed');
          await page.getByRole('status').filter({ hasText: body.data.matched ? 'Matched!' : 'Not quite' }).waitFor({ timeout: 20000 });
          await page.waitForFunction(() => !document.querySelector('[data-testid="match-left"]:disabled:not(.is-correct)'), { timeout: 20000 });
          if (body.data.matched) { await left.nth(i).waitFor({ state: 'visible' }); break; }
        }
      }
      await page.getByRole('button', { name: 'Finish game' }).click({ timeout: 20000 });
      await page.getByRole('heading', { name: 'Pairs complete!' }).waitFor({ timeout: 30000 });
      phase = 'navigation';
      await page.goto(new URL('/leaderboard', base).href);
      await page.goto(new URL('/history', base).href);
    } catch (error) {
      failures.push({ player: index + 1, phase, kind: error.name, detail: String(error.message).split('\n')[0].slice(0, 160) });
    } finally { closing = true; await context.close(); }
  }));
} finally { await browser.close(); }
const times = samples.map(s => s.ms).sort((a,b) => a-b);
const percentile = p => times.length ? Math.round(times[Math.min(times.length - 1, Math.ceil(times.length * p) - 1)]) : null;
const bad = samples.filter(s => s.status >= 400 || s.status === 0).length;
console.log(JSON.stringify({ players: 10, elapsedMs: Math.round(performance.now() - start), apiRequests: samples.length, failedResponses: bad, p50Ms: percentile(.5), p95Ms: percentile(.95), failures }, null, 2));
if (failures.length || bad || !samples.length) process.exitCode = 1;

import { execFileSync, spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { existsSync, mkdtempSync, mkdirSync, readdirSync, rmSync, writeFileSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { createServer } from 'node:net';
import { startGateway } from './gateway.mjs';

const mode = process.argv[2] || 'all';
if (!['all', 'browser', 'load', 'serve'].includes(mode)) throw new Error('Use all, browser, load or serve');
const root = resolve('.');
function pgDirectory() {
  const candidates = [process.env.PG_BIN, '/opt/homebrew/opt/postgresql@16/bin', '/opt/homebrew/opt/postgresql@17/bin'];
  try { candidates.push(execFileSync('pg_config', ['--bindir'], { encoding: 'utf8' }).trim()); } catch {}
  const bin = candidates.find(p => p && existsSync(join(p, 'initdb')) && existsSync(join(p, 'postgres')));
  if (!bin) throw new Error('PostgreSQL server tools required. Set PG_BIN to the directory containing initdb and postgres.');
  return bin;
}
async function freePort(port) {
  await new Promise((ok, fail) => {
    const s = createServer();
    s.once('error', fail); s.listen(port, '127.0.0.1', () => s.close(ok));
  });
}
await freePort(3320);
await freePort(3321);
const bin = pgDirectory(), dir = mkdtempSync(join(tmpdir(), 'teyo-qa-')), socket = join(dir, 'socket');
mkdirSync(socket);
const run = (name, args, options = {}) => execFileSync(join(bin, name), args, { stdio: 'pipe', ...options });
const sql = args => run('psql', ['-X', '-q', '-v', 'ON_ERROR_STOP=1', '-h', socket, '-d', 'postgres', ...args]);
let started = false, gateway, next, stopping = false;
const children = new Set();
function child(command, args, env, options = {}) {
  const p = spawn(command, args, { cwd: root, env, stdio: 'inherit', ...options });
  children.add(p); p.once('exit', () => children.delete(p)); return p;
}
function waitChild(p) {
  return new Promise((ok, fail) => { p.once('error', fail); p.once('exit', code => code === 0 ? ok() : fail(new Error('Process exited ' + code))); });
}
async function cleanup() {
  if (stopping) return; stopping = true;
  for (const p of children) p.kill('SIGTERM');
  if (gateway) { gateway.server.close(); await gateway.pool.end().catch(() => {}); }
  if (started) { try { run('pg_ctl', ['-D', join(dir, 'data'), '-m', 'immediate', 'stop']); } catch {} }
  rmSync(dir, { recursive: true, force: true });
}
for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => { void cleanup().finally(() => process.exit(130)); });
try {
  run('initdb', ['-D', join(dir, 'data'), '-A', 'trust', '--no-locale', '-E', 'UTF8']);
  run('pg_ctl', ['-D', join(dir, 'data'), '-l', join(dir, 'postgres.log'), '-o', "-F -c listen_addresses='' -k " + socket, 'start']);
  started = true;
  sql(['-c', `CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role BYPASSRLS;
    CREATE SCHEMA auth; CREATE TABLE auth.users(id uuid PRIMARY KEY,email text,raw_user_meta_data jsonb);
    CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS
      $$ SELECT nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
    GRANT USAGE ON SCHEMA auth,public TO anon,authenticated,service_role;
    ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT,INSERT,UPDATE,DELETE ON TABLES TO anon,authenticated,service_role;`]);
  for (const file of readdirSync('supabase/migrations').filter(f => f.endsWith('.sql')).sort()) sql(['-f', 'supabase/migrations/' + file]);
  sql(['-f', 'scripts/qa/seed.sql']);
  const secret = randomBytes(32).toString('hex'), serviceKey = randomBytes(32).toString('hex'), password = randomBytes(24).toString('hex');
  gateway = startGateway({ socket, secret, serviceKey, password });
  await new Promise((ok, fail) => { gateway.server.once('listening', ok); gateway.server.once('error', fail); });
  const env = { ...process.env, TEYO_QA: '1', TEYO_E2E: '0', NEXT_TELEMETRY_DISABLED: '1',
    NEXT_PUBLIC_SUPABASE_URL: 'http://127.0.0.1:3321', NEXT_PUBLIC_SUPABASE_ANON_KEY: 'qa-anon',
    SUPABASE_SERVICE_ROLE_KEY: serviceKey, QA_PASSWORD: password, QA_PG_SOCKET: socket,
    QA_BASE_URL: 'http://127.0.0.1:3320', APP_URL: 'http://127.0.0.1:3320' };
  const nextBin = join(root, 'node_modules/next/dist/bin/next');
  if (process.env.QA_PRODUCTION === '1') await waitChild(child(process.execPath, [nextBin, 'build'], env));
  next = child(process.execPath, [nextBin, process.env.QA_PRODUCTION === '1' ? 'start' : 'dev', '--hostname', '127.0.0.1', '--port', '3320'], env);
  const deadline = Date.now() + 180000;
  for (;;) {
    if (next.exitCode !== null) throw new Error('Next server exited before readiness');
    try { if ((await fetch(env.QA_BASE_URL)).ok) break; } catch {}
    if (Date.now() > deadline) throw new Error('Next server readiness timed out');
    await new Promise(r => setTimeout(r, 1000));
  }
  console.log('Disposable QA stack ready at ' + env.QA_BASE_URL);
  if (mode === 'serve') await waitChild(next);
  if (mode === 'all' || mode === 'browser') await waitChild(child(process.execPath, ['scripts/qa/browser-load.mjs'], env));
  if (mode === 'all' || mode === 'load') {
    // The disposable server shares one untrusted-proxy address bucket locally.
    // Reset only its synthetic rate-limit windows between independent workloads.
    await gateway.pool.query('TRUNCATE public.auth_attempt_windows');
    const summary = join(dir, 'k6-summary.json');
    await waitChild(child('k6', ['run', '--summary-export', summary, 'scripts/qa/gameplay.k6.js'], env));
    const report = JSON.parse(readFileSync(summary, 'utf8'));
    const metrics = Object.fromEntries(Object.entries(report.metrics).filter(([key]) =>
      /^(http_reqs|http_req_duration|http_req_failed|checks|iterations|vus|vus_max|iteration_duration)(\{|$)/.test(key)));
    mkdirSync('docs/qa/evidence', { recursive: true });
    writeFileSync('docs/qa/evidence/k6-summary.json', JSON.stringify(metrics, null, 2) + '\n');
  }
  if (mode !== 'serve') {
    const audit = (await gateway.pool.query(`SELECT
      (SELECT count(*)::integer FROM public.quest_rewards) AS reward_rows,
      (SELECT count(*)::integer FROM (SELECT user_id,mode,level,reward_key FROM public.quest_rewards
         GROUP BY 1,2,3,4 HAVING count(*)>1) d) AS duplicate_rewards,
      (SELECT count(*)::integer FROM public.user_stats s WHERE s.total_xp <>
        coalesce((SELECT sum(r.amount) FROM public.quest_rewards r WHERE r.user_id=s.user_id),0) +
        coalesce((SELECT sum(c.xp) FROM public.daily_login_claims c WHERE c.user_id=s.user_id),0)) AS xp_mismatches,
      (SELECT count(*)::integer FROM public.daily_login_claims) AS daily_login_claims,
      (SELECT count(*)::integer FROM public.game_rounds WHERE finalized) AS completed_rounds`)).rows[0];
    console.log('Local database integrity:', JSON.stringify(audit));
    if (audit.duplicate_rewards || audit.xp_mismatches || !audit.completed_rounds) throw new Error('Database integrity check failed');
    mkdirSync('docs/qa/evidence', { recursive: true });
    writeFileSync('docs/qa/evidence/database-' + (mode === 'browser' ? 'browser' : 'load') + '-audit.json', JSON.stringify(audit, null, 2) + '\n');
  }
} catch (error) {
  console.error(error.message);
  if (error.stderr) console.error(String(error.stderr).slice(-4000));
  process.exitCode = 1;
} finally { await cleanup(); }

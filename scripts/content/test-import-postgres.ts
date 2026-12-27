// Exercise the exporter using a private, temporary PostgreSQL cluster.
// Requires initdb, pg_ctl and psql on PATH (or set PG_BIN).
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, mkdirSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { join, relative } from 'node:path';
import { userInfo } from 'node:os';
import { loadLegacyBank } from './legacy';
import { legacyItems } from './semantic-candidates';
import { validateContent, type Batch } from './validation';
import { prepareRows, renderSql } from './import-sql';

const root = join(process.cwd(), 'content/bible-quest');
function files(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap(e =>
    e.isDirectory() ? files(join(dir, e.name)) : e.name.endsWith('.json') ? [join(dir, e.name)] : []);
}
const batches: Batch[] = ['ot', 'nt', 'quiz', 'pairs', 'match-pairs']
  .filter(dir => existsSync(join(root, dir))).flatMap(dir => files(join(root, dir))).sort()
  .map(path => ({ file: relative(root, path), records: JSON.parse(readFileSync(path, 'utf8')) }));
const legacy = loadLegacyBank();
const result = validateContent(batches, JSON.parse(readFileSync(join(root, 'reviews.json'), 'utf8')),
  legacy.questions, legacy.pairs, legacyItems());
if (result.errors.length) throw new Error('Content validation failed: ' + JSON.stringify(result.errors.slice(0, 10)));
const ready = prepareRows(result).rows;
const quiz = ready.find(r => r.row.type !== 'match_pairs');
const board = ready.find(r => r.row.type === 'match_pairs');
if (!quiz || !board) throw new Error('A quiz and a complete matching board are required');
const rows = [quiz.row, board.row];
const dir = mkdtempSync('/tmp/teyo-pg-');
const data = join(dir, 'data');
const socket = join(dir, 'socket');
mkdirSync(socket);
const bin = (name: string) => process.env.PG_BIN ? join(process.env.PG_BIN, name) : name;
const run = (name: string, args: string[], input?: string) =>
  execFileSync(bin(name), args, { input, encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'] });
const args = ['-X', '-q', '-A', '-t', '-v', 'ON_ERROR_STOP=1', '-h', socket, '-p', '5432', '-U', userInfo().username, '-d', 'postgres'];
const sql = (input: string) => run('psql', args, input);
let started = false;
try {
  run('initdb', ['-D', data, '-A', 'trust', '--no-locale']);
  run('pg_ctl', ['-D', data, '-l', join(dir, 'server.log'), '-o', `-F -c listen_addresses='' -k ${socket} -p 5432`, 'start']);
  started = true;
  const migration = readFileSync(join(process.cwd(), 'supabase/migrations/001_initial_schema.sql'), 'utf8');
  const table = migration.match(/CREATE TABLE questions \([\s\S]*?\n\);/)?.[0].replace('uuid_generate_v4()', 'gen_random_uuid()');
  if (!table) throw new Error('Questions schema not found');
  sql(table + `\nINSERT INTO questions (id,type,testament,book,topic,difficulty,question_text,explanation,scripture_reference)
    VALUES ('00000000-0000-0000-0000-000000000001','true_false','old','Genesis','sentinel','easy','Existing','Existing','Genesis 1');`);
  const count = () => sql('SELECT count(*) FROM questions').trim();
  sql(renderSql(rows));
  if (count() !== '1') throw new Error('Dry run changed existing data');
  sql(renderSql(rows, true));
  if (count() !== '3') throw new Error('Import did not insert both rows');
  sql(renderSql(rows, true));
  if (count() !== '3') throw new Error('Retry duplicated rows');
  const conflict = spawnSync(bin('psql'), args, { input: renderSql([{ ...rows[0], question_text: 'Changed' }], true), encoding: 'utf8' });
  if (conflict.status === 0 || !conflict.stderr.includes('existing content ID has changed')) throw new Error('Changed ID was not rejected');
  if (sql("SELECT count(*) FROM questions WHERE topic='sentinel'").trim() !== '1') throw new Error('Existing row changed');
  console.log('Local PostgreSQL import passed: rollback, insert, retry, conflict and preservation.');
  if (process.argv.includes('--sampling')) {
    sql(`CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role;
      CREATE TABLE public.user_answers (user_id uuid, question_id uuid, is_correct boolean);
      CREATE INDEX ON public.user_answers (user_id, question_id);`);
    sql(readFileSync(join(process.cwd(), 'supabase/migrations/20261227043742_efficient_quest_question_sampling.sql'), 'utf8'));
    sql(`BEGIN;
      INSERT INTO public.questions(type,testament,book,topic,difficulty,question_text,options,correct_option_id,explanation,scripture_reference,review_status)
      SELECT 'multiple_choice','old','Genesis','sampling-fixture','easy','Fixture ' || n,
        '[{"id":"a","text":"A"},{"id":"b","text":"B"}]'::jsonb,'a','Fixture','Genesis 1:1','approved'
      FROM generate_series(1,50000) n;
      ANALYZE public.questions;
      INSERT INTO public.user_answers SELECT '00000000-0000-0000-0000-000000000002',id,false
        FROM public.questions WHERE topic='sampling-fixture' LIMIT 1;
      DO \$test\$
      DECLARE
        u uuid := '00000000-0000-0000-0000-000000000002';
        a uuid[]; b uuid[]; n integer;
      BEGIN
        SELECT count(*) INTO n FROM public.select_quest_questions(u,'quiz','sampling-fixture','easy',10,NULL);
        IF n <> 10 THEN RAISE EXCEPTION 'Quiz sampling count failed'; END IF;
        SELECT count(*) INTO n FROM public.select_quest_questions(u,'quiz','sampling-fixture','hard',10,NULL);
        IF n <> 0 THEN RAISE EXCEPTION 'Difficulty filter failed'; END IF;
        SELECT array_agg(id) INTO a FROM public.select_quest_questions(u,'daily_challenge','sampling-fixture','easy',10,'2026-01-01');
        SELECT array_agg(id) INTO b FROM public.select_quest_questions(u,'daily_challenge','sampling-fixture','easy',10,'2026-01-01');
        IF a IS DISTINCT FROM b OR cardinality(a) <> 10 THEN RAISE EXCEPTION 'Daily selection is unstable'; END IF;
        SELECT count(*) INTO n FROM public.select_quest_questions(u,'practice_mistakes','sampling-fixture','easy',10,NULL);
        IF n <> 1 THEN RAISE EXCEPTION 'Mistake selection failed'; END IF;
        SELECT count(*) INTO n FROM public.select_quest_questions(NULL,'quiz','sampling-fixture','easy',10,NULL);
        IF n <> 0 THEN RAISE EXCEPTION 'Missing user accepted'; END IF;
      END \$test\$;
      ROLLBACK;`);
    console.log('Local PostgreSQL sampling passed on a 50,000-row fixture.');
  }
  if (process.argv.includes('--full')) {
    const chunks = Array.from({ length: Math.ceil(ready.length / 250) }, (_, i) =>
      ready.slice(i * 250, (i + 1) * 250).map(entry => entry.row));
    for (const chunk of chunks) sql(renderSql(chunk));
    if (count() !== '3') throw new Error('Full dry run changed existing data');
    for (const chunk of chunks) sql(renderSql(chunk, true));
    const expected = String(ready.length + 1);
    if (count() !== expected) throw new Error('Full import count differs from export');
    for (const chunk of chunks) sql(renderSql(chunk, true));
    if (count() !== expected) throw new Error('Full retry duplicated rows');
    if (sql("SELECT count(*) FROM questions WHERE topic='sentinel'").trim() !== '1') throw new Error('Full import changed existing data');
    console.log(`Full local import passed: ${ready.length} rows in ${chunks.length} chunks, with dry run and retry.`);
  }
  if (process.argv.includes('--gameplay')) {
    // Keep the real migration and gameplay tests in a separate disposable database.
    sql('CREATE DATABASE teyo_gameplay');
    const gameArgs = [...args.slice(0, -1), 'teyo_gameplay'];
    const gameSql = (input: string) => run('psql', gameArgs, input);
    gameSql(`DO $$ BEGIN
      IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname='anon') THEN CREATE ROLE anon; END IF;
      IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname='authenticated') THEN CREATE ROLE authenticated; END IF;
      IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname='service_role') THEN CREATE ROLE service_role; END IF;
      END $$;
      CREATE SCHEMA auth;
      CREATE TABLE auth.users (id uuid PRIMARY KEY, email text, raw_user_meta_data jsonb);
      CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS
        $$ SELECT nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;`);
    const migrations = join(process.cwd(), 'supabase/migrations');
    const names = readdirSync(migrations).filter(name =>
      /^(001_|002_|004_|005_|006_|007_|20261226092107_|20261226114102_|20261227043742_)/.test(name)).sort();
    for (const name of names) gameSql(readFileSync(join(migrations, name), 'utf8'));
    const samples = ['multiple_choice', 'true_false', 'fill_blank'].map(type => {
      const entry = ready.find(r => r.row.type === type);
      if (!entry) throw new Error('Missing gameplay sample for ' + type);
      return entry.row;
    });
    samples.push(board.row);
    gameSql(renderSql(samples, true));
    const imported = gameSql("SELECT count(*) FROM public.questions WHERE review_status='approved'").trim();
    if (imported !== String(samples.length)) throw new Error('Gameplay database did not retain the exported sample rows');
    for (const name of ['game_action.sql', 'quest_progression.sql', 'resumable_quest_attempts.sql',
      'stale_quest_resumes.sql', 'efficient_quest_question_sampling.sql']) {
      gameSql(readFileSync(join(process.cwd(), 'supabase/tests', name), 'utf8'));
    }
    gameSql(readFileSync(join(process.cwd(), 'scripts/content/test-gameplay-samples.sql'), 'utf8'));
    console.log('Local PostgreSQL gameplay migrations, progression, resume, sampling and sample import passed.');
  }
} finally {
  if (started) run('pg_ctl', ['-D', data, 'stop', '-m', 'fast']);
  rmSync(dir, { recursive: true, force: true });
}

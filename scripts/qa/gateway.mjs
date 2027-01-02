// Loopback-only Supabase protocol adapter for a disposable PostgreSQL QA cluster.
// Authentication is synthetic. Game RPCs execute the real migrated SQL.
import { createServer } from 'node:http';
import { createHmac, timingSafeEqual } from 'node:crypto';
import pg from 'pg';

const rpcArgs = {
  check_auth_attempt: ['p_bucket:text', 'p_limit:integer'],
  quest_overview: ['p_user_id:uuid'],
  quest_find: ['p_user_id:uuid', 'p_mode:text', 'p_level:integer'],
  quest_resume: ['p_user_id:uuid', 'p_session_id:uuid'],
  quest_start: ['p_user_id:uuid', 'p_data:jsonb'],
  quest_action: ['p_user_id:uuid', 'p_action:text', 'p_data:jsonb'],
  select_fixed_quest_items: ['p_mode:text', 'p_level:integer'],
  select_quest_questions: ['p_user_id:uuid', 'p_mode:text', 'p_topic:text', 'p_difficulty:text', 'p_count:integer', 'p_day:text'],
  daily_login_reward_status: ['p_user_id:uuid'],
  claim_daily_login_reward: ['p_user_id:uuid'],
  get_quest_leaderboard: ['p_limit:integer', 'p_offset:integer', 'p_period:text'],
};
const tables = new Set(['profiles', 'user_stats', 'quiz_sessions', 'matching_sessions', 'user_answers',
  'user_achievements', 'achievements', 'quest_progress', 'game_rounds', 'daily_challenge_completions',
  'daily_challenges', 'daily_login_claims', 'daily_login_rewards']);
const setReturning = new Set(['select_fixed_quest_items', 'select_quest_questions']);
const encode = x => Buffer.from(JSON.stringify(x)).toString('base64url');

export function startGateway({ socket, secret, serviceKey, password, port = 3321 }) {
  if (!socket?.startsWith('/') || !secret || !serviceKey || !password) throw new Error('Disposable QA configuration required');
  const pool = new pg.Pool({ host: socket, database: 'postgres', max: 20 });
  const sign = value => createHmac('sha256', secret).update(value).digest('base64url');
  function token(user) {
    const body = encode({ alg: 'HS256', typ: 'JWT' }) + '.' + encode({ sub: user.id, role: 'authenticated', exp: Math.floor(Date.now()/1000)+86400 });
    return body + '.' + sign(body);
  }
  function identity(bearer) {
    try {
      const parts = bearer.split('.');
      if (parts.length !== 3) return null;
      const expected = Buffer.from(sign(parts[0] + '.' + parts[1]));
      const actual = Buffer.from(parts[2]);
      if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return null;
      const claims = JSON.parse(Buffer.from(parts[1], 'base64url'));
      return claims.exp > Date.now()/1000 ? claims.sub : null;
    } catch { return null; }
  }
  function user(row) {
    return { id: row.id, email: row.email, aud: 'authenticated', role: 'authenticated',
      app_metadata: {}, user_metadata: { username: row.username }, created_at: '2027-01-01T00:00:00Z' };
  }
  const server = createServer(async (req, res) => {
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Access-Control-Allow-Origin', 'http://127.0.0.1:3320');
    res.setHeader('Access-Control-Allow-Headers', 'authorization,apikey,content-type,prefer,range,x-client-info,accept-profile,content-profile');
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PATCH,OPTIONS');
    const send = (status, body) => { res.writeHead(status); res.end(body === undefined ? '' : JSON.stringify(body)); };
    if (req.method === 'OPTIONS') return send(204);
    const url = new URL(req.url, 'http://127.0.0.1');
    const bearer = (req.headers.authorization || '').replace(/^Bearer /i, '');
    const admin = bearer === serviceKey && req.headers.apikey === serviceKey;
    const uid = identity(bearer);
    try {
      let body = {};
      if (req.method === 'POST' || req.method === 'PATCH') {
        let raw = '';
        for await (const chunk of req) { raw += chunk; if (raw.length > 2_000_000) return send(413, { message: 'Too large' }); }
        body = raw ? JSON.parse(raw) : {};
      }
      if (url.pathname === '/auth/v1/token' && req.method === 'POST') {
        const row = (await pool.query('SELECT id,username,email FROM public.profiles WHERE email=$1', [body.email])).rows[0];
        if (!row || body.password !== password) return send(400, { message: 'Invalid credentials', code: 'invalid_credentials' });
        const u = user(row), access_token = token(u);
        return send(200, { access_token, refresh_token: access_token, token_type: 'bearer', expires_in: 86400,
          expires_at: Math.floor(Date.now()/1000)+86400, user: u });
      }
      const authUser = url.pathname.match(/^\/auth\/v1\/admin\/users\/([0-9a-f-]+)$/);
      if (url.pathname === '/auth/v1/user' || authUser) {
        if (authUser && !admin) return send(403, { message: 'Forbidden' });
        const id = authUser ? authUser[1] : uid;
        if (!id) return send(401, { message: 'Invalid session' });
        const row = (await pool.query('SELECT id,username,email FROM public.profiles WHERE id=$1', [id])).rows[0];
        return row ? send(200, authUser ? { user: user(row) } : user(row)) : send(404, { message: 'Not found' });
      }
      if (url.pathname === '/auth/v1/logout') return send(204);
      const rpc = url.pathname.match(/^\/rest\/v1\/rpc\/([a-z_]+)$/);
      if (rpc) {
        const name = rpc[1], args = rpcArgs[name];
        if ((!admin && !(uid && name === 'get_quest_leaderboard')) || !args || req.method !== 'POST') return send(403, { message: 'Forbidden' });
        const values = args.map(a => { const [key, type] = a.split(':'); return type === 'jsonb' ? JSON.stringify(body[key]) : body[key]; });
        const placeholders = args.map((a, i) => '$' + (i+1) + '::' + a.split(':')[1]).join(',');
        const client = await pool.connect();
        let result;
        try {
          await client.query('BEGIN');
          await client.query('SET LOCAL ROLE ' + (admin ? 'service_role' : 'authenticated'));
          if (uid) await client.query("SELECT set_config('request.jwt.claim.sub',$1,true)", [uid]);
          result = await client.query(setReturning.has(name)
            ? 'SELECT * FROM public.' + name + '(' + placeholders + ')'
            : 'SELECT public.' + name + '(' + placeholders + ') AS value', values);
          await client.query('COMMIT');
        } catch (e) { await client.query('ROLLBACK'); throw e; }
        finally { client.release(); }
        return send(200, setReturning.has(name) ? result.rows : result.rows[0]?.value ?? null);
      }
      const table = url.pathname.match(/^\/rest\/v1\/([a-z_]+)$/)?.[1];
      if (!table || !tables.has(table) || req.method !== 'GET' || (!admin && !uid)) return send(403, { message: 'Forbidden' });
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        await client.query('SET LOCAL ROLE ' + (admin ? 'service_role' : 'authenticated'));
        if (uid) await client.query("SELECT set_config('request.jwt.claim.sub',$1,true)", [uid]);
        const columns = new Set((await client.query('SELECT column_name FROM information_schema.columns WHERE table_schema=$1 AND table_name=$2', ['public', table])).rows.map(r => r.column_name));
        const filters = [], values = [];
        for (const [key, value] of url.searchParams) {
          if (columns.has(key) && value.startsWith('eq.')) {
            values.push(value.slice(3)); filters.push('"' + key + '"=$' + values.length);
          }
        }
        const order = url.searchParams.get('order')?.split(',')[0]?.split('.');
        const orderSql = order && columns.has(order[0]) ? ' ORDER BY "' + order[0] + '" ' + (order[1] === 'desc' ? 'DESC' : 'ASC') : '';
        const limit = Math.min(1000, Math.max(0, Number(url.searchParams.get('limit') || 1000) || 0));
        const offset = Math.max(0, Number(url.searchParams.get('offset') || 0) || 0);
        const where = filters.length ? ' WHERE ' + filters.join(' AND ') : '';
        const rows = (await client.query('SELECT * FROM public."' + table + '"' + where + orderSql + ' LIMIT ' + Math.floor(limit) + ' OFFSET ' + Math.floor(offset), values)).rows;
        const count = (await client.query('SELECT count(*)::integer AS n FROM public."' + table + '"' + where, values)).rows[0].n;
        await client.query('COMMIT');
        res.setHeader('Content-Range', (rows.length ? '0-' + (rows.length-1) : '*') + '/' + count);
        if ((req.headers.accept || '').includes('application/vnd.pgrst.object+json')) {
          if (rows.length !== 1) return send(406, { code: 'PGRST116', message: 'Expected one row', details: '' });
          return send(200, rows[0]);
        }
        return send(200, rows);
      } catch (e) { await client.query('ROLLBACK'); throw e; }
      finally { client.release(); }
    } catch (error) {
      // Do not log payloads, tokens, SQL parameters or player data.
      return send(400, { code: error.code || 'QA_GATEWAY_ERROR', message: error.message, details: null, hint: null });
    }
  });
  server.listen(port, '127.0.0.1');
  return { server, pool };
}

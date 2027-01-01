// Local-only synthetic Supabase identity. No production credentials or network calls.
// This fixture is loaded by both Node's CommonJS entry point and Playwright.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { createServer } = require('node:http');
const user = {
  id: '11111111-1111-4111-8111-111111111111',
  email: 'test@example.invalid', aud: 'authenticated', role: 'authenticated',
  app_metadata: {}, user_metadata: { username: 'test_player' },
  created_at: '2026-01-01T00:00:00Z',
};
function session() {
  const exp = Math.floor(Date.now() / 1000) + 86400;
  const encode = value => Buffer.from(JSON.stringify(value)).toString('base64url');
  const access_token = encode({ alg: 'HS256', typ: 'JWT' }) + '.' +
    encode({ sub: user.id, role: 'authenticated', exp }) + '.fixture';
  return { access_token, refresh_token: 'fixture-refresh', token_type: 'bearer', expires_in: 86400, expires_at: exp, user };
}
module.exports = { user, session };
if (require.main === module) {
  createServer((req, res) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Headers', '*');
    res.setHeader('Content-Type', 'application/json');
    if (req.method === 'OPTIONS') { res.writeHead(204).end(); return; }
    const path = new URL(req.url, 'http://127.0.0.1').pathname;
    const send = data => res.end(JSON.stringify(data));
    if (path === '/auth/v1/user' || path === '/auth/v1/admin/users/' + user.id) {
      if (!req.headers.authorization) { res.writeHead(401).end('{}'); return; }
      send(user); return;
    }
    if (path === '/auth/v1/token') { send(session()); return; }
    if (path === '/auth/v1/logout') { res.writeHead(204).end(); return; }
    if (path.startsWith('/rest/v1/rpc/')) { send(true); return; }
    if (path === '/rest/v1/profiles') {
      send({ id: user.id, username: 'test_player', display_name: 'Test Player', email: user.email }); return;
    }
    send([]);
  }).listen(3211, '127.0.0.1');
}

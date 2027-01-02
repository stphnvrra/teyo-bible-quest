/* global __ENV, __VU, __ITER */
import http from 'k6/http';
import { check, sleep } from 'k6';

const base = __ENV.QA_BASE_URL;
if (base !== 'http://127.0.0.1:3320' || !__ENV.QA_PASSWORD)
  throw new Error('Only the disposable loopback QA stack is permitted.');

export const options = {
  scenarios: { gameplay: { executor: 'constant-vus', vus: 10, duration: __ENV.QA_LOAD_DURATION || '5m', gracefulStop: '60s' } },
  noCookiesReset: true,
  summaryTrendStats: ['avg', 'min', 'med', 'max', 'p(90)', 'p(95)', 'p(99)'],
  thresholds: {
    checks: ['rate==1'],
    http_req_failed: ['rate<0.01'],
    http_req_duration: ['p(95)<1000'],
    'http_req_duration{endpoint:overview}': ['p(95)<1000'],
    'http_req_duration{endpoint:start}': ['p(95)<1000'],
    'http_req_duration{endpoint:answer}': ['p(95)<1000'],
    'http_req_duration{endpoint:complete}': ['p(95)<1000'],
    'http_req_duration{endpoint:results}': ['p(95)<1000'],
    'http_req_duration{endpoint:leaderboard}': ['p(95)<1000'],
  },
};

let loggedIn = false;
function request(method, path, body, endpoint) {
  const response = http.request(method, base + path, body === null ? null : JSON.stringify(body), {
    headers: { 'Content-Type': 'application/json', origin: base },
    tags: { endpoint, name: endpoint },
    timeout: '15s',
  });
  let data;
  try { data = response.json(); } catch { data = null; }
  const ok = check(response, { [endpoint + ' returns success']: r => r.status === 200 && !!data && data.success !== false });
  if (!ok) throw new Error(endpoint + ' failed with HTTP ' + response.status);
  return data;
}
function verify(label, condition) {
  if (!check(condition, { [label]: value => value === true })) throw new Error(label);
}
export default function runGameplay() {
  if (!loggedIn) {
    const username = 'qa' + String(30 + __VU).padStart(2, '0');
    request('POST', '/api/auth/login', { username, password: __ENV.QA_PASSWORD }, 'login');
    loggedIn = true;
  }
  const overview = request('GET', '/api/attempts', null, 'overview');
  verify('progression returned', Array.isArray(overview.data.modes));
  const matching = __ITER % 2 === 1;
  const path = matching ? '/api/matching' : '/api/quiz';
  const started = request('POST', path + '/preload', matching ? { level: 1 } : { mode: 'quiz', level: 1 }, 'start').data;
  verify('round has id', typeof started.sessionId === 'string');
  sleep(0.5);
  if (matching) {
    verify('six pairs available', started.leftItems.length === 6);
    for (const left of started.leftItems) {
      const number = left.text.match(/Person (\d+)/)[1];
      const right = started.rightItems.find(item => item.text === 'Event ' + number);
      verify('matching partner exists', !!right);
      const answer = request('PATCH', path, { sessionId: started.sessionId, leftId: left.id, rightId: right.id }, 'answer').data;
      verify('pair accepted', answer.matched === true);
      sleep(0.5);
    }
  } else {
    verify('ten questions available', started.questions.length === 10);
    for (const question of started.questions) {
      const answer = request('PATCH', path, { sessionId: started.sessionId, questionId: question.id, selectedOptionId: 'a' }, 'answer').data;
      verify('answer correct', answer.isCorrect === true);
      sleep(0.5);
    }
  }
  const result = request('PATCH', path, { sessionId: started.sessionId, complete: true }, 'complete').data;
  verify('round passed', result.passed === true);
  const saved = request('GET', '/api/attempts', null, 'results').data;
  verify('saved round removed from active attempts', !saved.attempts.some(a => a.sessionId === started.sessionId));
  const ranks = request('GET', '/api/leaderboard?limit=20', null, 'leaderboard');
  verify('leaderboard includes current player', !!ranks.meta.myEntry);
  sleep(1);
}

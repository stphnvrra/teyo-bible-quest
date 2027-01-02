import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';

function files(root) {
  return readdirSync(root, { withFileTypes: true }).flatMap(entry => {
    const path = join(root, entry.name);
    return entry.isDirectory() ? files(path) : [path];
  });
}
const app = files('src/app').filter(p => /\/(page|route)\.tsx?$/.test(p)).sort();
const migrations = files('supabase/migrations').filter(p => p.endsWith('.sql')).sort();
const routes = app.map(path => {
  const route = '/' + relative('src/app', path).replace(/\/?(page|route)\.tsx?$/, '');
  const source = readFileSync(path, 'utf8');
  const methods = path.endsWith('route.ts') ? [
    ...[...source.matchAll(/export (?:async function|function|const) (GET|POST|PATCH|PUT|DELETE)\b/g)].map(m => m[1]),
    ...[...source.matchAll(/export \{\s*(GET|POST|PATCH|PUT|DELETE)\s*\} from/g)].map(m => m[1]),
  ].join(', ') : 'Page';
  return '| ' + route + ' | ' + methods + ' | \`' + path + '\` |';
});
const env = new Set();
for (const path of files('src').filter(p => /\.[jt]sx?$/.test(p))) {
  for (const match of readFileSync(path, 'utf8').matchAll(/process\.env\.([A-Z][A-Z0-9_]*)/g)) env.add(match[1]);
}
const output = [
  '# System inventory',
  '',
  'Generated route and migration listings from the working tree by \`node scripts/qa/inventory.mjs\`. The architectural notes describe the application at the audited revision.',
  '',
  '## Architecture',
  '',
  'The Next.js App Router serves public pages, authenticated player pages and JSON API routes. React components manage the game interface. Supabase Auth supplies sessions, PostgreSQL stores player and game records, and server-only RPCs validate submissions and rewards. Browser storage holds a cached player snapshot and tab notifications. Vercel is the deployment platform.',
  '',
  '## Routes',
  '',
  '| Route | Methods | Source |',
  '| --- | --- | --- |',
  ...routes.map(r => r.replaceAll('\\' + String.fromCharCode(96), String.fromCharCode(96))),
  '',
  '## Data and operations',
  '',
  'Core data includes profiles, user stats, questions, fixed levels, game rounds, session and answer records, quest progress and rewards, achievements, and daily login claims. Game writes use validated server routes and PostgreSQL functions. Read-only hosted catalog checks are described in the database audit.',
  '',
  '### Migration files',
  '',
  ...migrations.map(p => '- ' + p),
  '',
  '### Runtime environment variable names',
  '',
  'Values are deliberately excluded. Public Supabase variables are available to the browser. Service-role credentials must remain server-side.',
  '',
  ...[...env].sort().map(n => '- ' + n),
  '',
  '## External dependencies',
  '',
  '- Supabase Auth and PostgreSQL for identity and data.',
  '- Vercel for hosting and builds.',
  '- Next.js font fetching during builds when fonts are not cached.',
  '- Playwright, Vitest, pgTAP and k6 for the QA workflows.',
  '',
].join('\n').replaceAll('\\' + String.fromCharCode(96), String.fromCharCode(96));
writeFileSync('docs/qa/SYSTEM-INVENTORY.md', output);

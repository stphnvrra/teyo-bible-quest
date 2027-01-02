import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';

// Catch builds that ship raw Tailwind directives or omit utility classes.
const dist = process.env.TEYO_QA === '1' ? '.next-qa' : process.env.TEYO_E2E === '1' ? '.next-e2e' : '.next';
const chunks = join(process.cwd(), dist, 'static', 'chunks');
const files = (await readdir(chunks)).filter((file) => file.endsWith('.css'));
const css = (await Promise.all(files.map((file) => readFile(join(chunks, file), 'utf8')))).join('\n');
const required = ['.flex{', '.items-center{', '.font-display{', '--color-deep-navy'];
const missing = required.filter((rule) => !css.includes(rule));

if (missing.length || /@theme\b|@import\s+["']tailwindcss/.test(css)) {
  console.error('Production CSS was not compiled correctly.', { missing });
  process.exit(1);
}

console.log('Production CSS utilities and theme tokens verified.');

import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';

// Catch builds that ship raw Tailwind directives or omit utility classes.
const chunks = join(process.cwd(), '.next', 'static', 'chunks');
const files = (await readdir(chunks)).filter((file) => file.endsWith('.css'));
const css = (await Promise.all(files.map((file) => readFile(join(chunks, file), 'utf8')))).join('\n');
const required = ['.flex{', '.items-center{', '.font-display{', '--color-deep-navy'];
const missing = required.filter((rule) => !css.includes(rule));

if (missing.length || /@theme\b|@import\s+["']tailwindcss/.test(css)) {
  console.error('Production CSS was not compiled correctly.', { missing });
  process.exit(1);
}

console.log('Production CSS utilities and theme tokens verified.');

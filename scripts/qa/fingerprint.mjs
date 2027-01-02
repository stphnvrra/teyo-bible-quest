import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, statSync } from 'node:fs';

const git = args => execFileSync('git', args, { encoding: 'utf8' });
const paths = [...new Set(git(['ls-files', '--cached', '--others', '--exclude-standard', '-z']).split('\0'))]
  .filter(p => p && !p.startsWith('docs/qa/') && existsSync(p) && statSync(p).isFile()).sort();
const digest = createHash('sha256');
for (const path of paths) {
  digest.update(path + '\0');
  digest.update(createHash('sha256').update(readFileSync(path)).digest());
}
console.log(JSON.stringify({ head: git(['rev-parse', 'HEAD']).trim(), branch: git(['branch', '--show-current']).trim(),
  codeSha256: digest.digest('hex'), files: paths.length, scope: 'Tracked and nonignored working files excluding docs/qa' }, null, 2));

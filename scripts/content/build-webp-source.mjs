// Rebuild the offline verse index from the pinned public-domain WEBP archive.
// Usage: node scripts/content/build-webp-source.mjs /path/to/engwebp_usfm.zip
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { gzipSync } from 'node:zlib';

const archive = process.argv[2];
if (!archive) throw new Error('Pass the WEBP USFM archive path');
const hash = createHash('sha256').update(readFileSync(archive)).digest('hex');
if (hash !== 'b9d3c346ca744451a0061599d800125107ac5ffbfda0a45cbb3a068e3c00c003') {
  throw new Error('Archive checksum differs from the documented edition');
}
const names = execFileSync('unzip', ['-Z1', archive], { encoding: 'utf8' }).trim().split('\n');
const books = {};
for (const name of names.filter(n => /^\d+-[A-Z0-9]{3}engwebp\.usfm$/.test(n))) {
  const source = execFileSync('unzip', ['-p', archive, name], { encoding: 'utf8', maxBuffer: 8_000_000 });
  const id = source.match(/^\\id (\S+)/m)?.[1];
  const book = source.match(/^\\toc2 (.+)/m)?.[1].trim();
  if (!id || !book || ['FRT', 'GLO'].includes(id)) continue;
  books[book] = {};
  let chapter = 0;
  let verse;
  const clean = line => line
    .replace(/\\f\s[\s\S]*?\\f\*/g, ' ')
    .replace(/\\x\s[\s\S]*?\\x\*/g, ' ')
    .replace(/\\\+?w\s+([^|\\]+)(?:\|[^\\]*)?\\\+?w\*/g, '$1')
    .replace(/\\[a-z0-9]+\*?\s*/gi, ' ')
    .replace(/\s+([.,;:!?])/g, '$1')
    .replace(/\s+/g, ' ').trim();
  for (const line of source.split(/\r?\n/)) {
    const c = line.match(/^\\c\s+(\d+)/);
    if (c) { chapter = Number(c[1]); verse = undefined; books[book][chapter] = {}; continue; }
    const v = line.match(/^\\v\s+(\d+(?:-\d+)?)\s*(.*)/);
    if (v && chapter) {
      verse = v[1];
      books[book][chapter][verse] = clean(v[2]);
    } else if (verse && line.trim() && !/^\\(?:s\d*|r|d|mt\d*|mte\d*|c)\b/.test(line)) {
      const part = clean(line);
      if (part) books[book][chapter][verse] += ' ' + part;
    } else if (/^\\(?:s\d*|r|d|mt\d*|mte\d*)\b/.test(line)) {
      verse = undefined;
    }
  }
}
if (Object.keys(books).length !== 66) throw new Error('Expected 66 books');
writeFileSync('content/bible-quest/source/webp-verses.json.gz', gzipSync(JSON.stringify(books), { level: 9 }));
console.log('Indexed', Object.keys(books).length, 'books');

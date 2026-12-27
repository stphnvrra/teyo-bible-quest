import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';

type Verses = Record<string, Record<string, Record<string, string>>>;
let index: Verses | undefined;

const aliases: Record<string, string> = {
  gen: 'Genesis', ex: 'Exodus', exod: 'Exodus', lev: 'Leviticus', num: 'Numbers',
  deut: 'Deuteronomy', josh: 'Joshua', judg: 'Judges', ps: 'Psalms', psalm: 'Psalms',
  prov: 'Proverbs', eccl: 'Ecclesiastes', isa: 'Isaiah', jer: 'Jeremiah',
  ezek: 'Ezekiel', dan: 'Daniel', matt: 'Matthew', mk: 'Mark', lk: 'Luke',
  jn: 'John', rom: 'Romans', gal: 'Galatians', eph: 'Ephesians', phil: 'Philippians',
  col: 'Colossians', heb: 'Hebrews', rev: 'Revelation',
};

function getIndex(): Verses {
  if (!index) index = JSON.parse(gunzipSync(readFileSync(join(process.cwd(), 'content/bible-quest/source/webp-verses.json.gz'))).toString('utf8')) as Verses;
  return index;
}

// Supports named books, chapter references, verse ranges, and semicolon-separated references.
// Missing verses in the source are rejected instead of silently substituting text.
export function getPassage(reference: string): string | null {
  const books = getIndex();
  let lastBook: string | undefined;
  const passages: string[] = [];
  for (const part of reference.replace(/[–—]/g, '-').split(';')) {
    let input = part.trim();
    const short = input.match(/^(.+?)\s+(\d+)(?:-(\d+))?$/);
    if (short && ['obadiah', 'philemon', '2 john', '3 john', 'jude'].includes(short[1].toLowerCase())) {
      input = short[1] + ' 1:' + short[2] + (short[3] ? '-' + short[3] : '');
    }
    const match = input.match(/^(?:(.+?)\s+)?(\d+)(?::(\d+)(?:-(?:(\d+):)?(\d+))?)?$/);
    if (!match) return null;
    if (match[1]) {
      const name = match[1].trim().toLowerCase().replace(/\.$/, '');
      lastBook = Object.keys(books).find(b => b.toLowerCase() === name) ?? aliases[name];
    }
    if (!lastBook || !books[lastBook]) return null;
    const book = books[lastBook];
    const chapter = Number(match[2]);
    const first = match[3] ? Number(match[3]) : undefined;
    const endChapter = match[4] ? Number(match[4]) : chapter;
    const last = match[5] ? Number(match[5]) : first;
    if (chapter < 1 || endChapter < 1 || (first !== undefined && first < 1) || (last !== undefined && last < 1)) return null;
    if (!book[chapter] || !book[endChapter] || endChapter < chapter || (endChapter === chapter && first && last && last < first)) return null;
    if (endChapter - chapter > 10) return null;
    for (let c = chapter; c <= endChapter; c++) {
      const verses = book[c];
      if (!verses) return null;
      if (!first) {
        passages.push(...Object.values(verses));
        break;
      }
      const start = c === chapter ? first : 1;
      const end = c === endChapter ? last! : Math.max(...Object.keys(verses).map(k => Number(k.split('-').at(-1))));
      for (let v = start; v <= end; v++) {
        const key = Object.keys(verses).find(k => {
          const [a, b = a] = k.split('-').map(Number);
          return v >= a && v <= b;
        });
        // WEB omits some traditionally numbered verses. A range can span
        // an omission, but its endpoints must exist in this edition.
        if (!key || !verses[key]) {
          if (v === start || v === end) return null;
          continue;
        }
        if (key.includes('-') && v > Number(key.split('-')[0]) && v !== start) continue;
        passages.push(verses[key]);
      }
    }
  }
  return passages.length ? passages.join(' ') : null;
}

export function hasReference(reference: string): boolean {
  return getPassage(reference) !== null;
}

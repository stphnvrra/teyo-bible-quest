import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { normalize, type ContentItem } from './schema';

type Span = { chapter: string; first: number; last: number };
export type CandidateItem = { id: string; reference: string; prompt: string; answer: string; kind: 'quiz' | 'pair'; legacy?: boolean };
export type SemanticCandidate = { id: string; otherId: string; reason: string; reference: string };

function spans(reference: string): Span[] {
  const result: Span[] = [];
  let book = '';
  for (const part of reference.replace(/[–—]/g, '-').split(';')) {
    const match = part.trim().match(/^(?:(.+?)\s+)?(\d+)(?::(\d+)(?:-(?:(\d+):)?(\d+))?)?$/);
    if (!match) continue;
    if (match[1]) book = normalize(match[1]);
    if (!book) continue;
    const singleChapter = !match[3] && ['obadiah', 'philemon', '2 john', '3 john', 'jude'].includes(book);
    const chapter = singleChapter ? 1 : Number(match[2]), first = Number(singleChapter ? match[2] : match[3] ?? 1);
    const endChapter = Number(match[4] ?? chapter), last = Number(singleChapter ? match[2] : match[5] ?? (match[3] ? first : 999));
    if (chapter < 1 || first < 1 || endChapter < chapter || endChapter - chapter > 10 || last < 1) continue;
    for (let c = chapter; c <= endChapter; c++) {
      result.push({ chapter: book + ' ' + c, first: c === chapter ? first : 1, last: c === endChapter ? last : 999 });
    }
  }
  return result;
}
function answerKey(value: string) {
  return normalize(value).replace(/^(the|an|a) /, '');
}
function words(value: string) {
  const stop = new Set(['the', 'and', 'that', 'what', 'which', 'with', 'from', 'his', 'her', 'was', 'were', 'for', 'who', 'how', 'did']);
  return new Set(normalize(value).split(' ').filter(w => w.length > 2 && !stop.has(w)));
}
function similarity(a: Set<string>, b: Set<string>) {
  let shared = 0;
  for (const word of a) if (b.has(word)) shared++;
  return shared / (a.size + b.size - shared || 1);
}
export function candidateItem(item: ContentItem): CandidateItem {
  return {
    id: item.id, reference: item.reference, kind: item.kind,
    prompt: item.kind === 'quiz' ? item.question : item.left,
    answer: item.kind === 'quiz' ? item.options[item.correctIndex] : item.right,
  };
}

// These are review leads. A shared answer or passage alone cannot prove a duplicate.
export function findSemanticCandidates(items: CandidateItem[]): SemanticCandidate[] {
  const index = new Map<string, { item: CandidateItem; span: Span; words: Set<string> }[]>();
  const answers = new Map<string, { item: CandidateItem; words: Set<string> }[]>();
  const pairPrompts = new Map<string, CandidateItem[]>();
  const candidates: SemanticCandidate[] = [];
  for (const item of items) {
    const locations = spans(item.reference);
    if (!locations.length) continue;
    const promptWords = words(item.prompt);
    const answer = answerKey(item.answer);
    if (item.kind === 'pair' && !item.legacy) {
      const key = answerKey(item.prompt);
      const previous = pairPrompts.get(key) ?? [];
      for (const other of previous) {
        if (answer !== answerKey(other.answer)) candidates.push({
          id: item.id, otherId: other.id, reference: item.reference,
          reason: 'Identical matching prompt has different answers',
        });
      }
      previous.push(item);
      pairPrompts.set(key, previous);
    }
    const compared = new Set<string>();
    for (const location of locations) for (const other of index.get(location.chapter) ?? []) {
      if (item.legacy && other.item.legacy) continue;
      if (location.first > other.span.last || other.span.first > location.last) continue;
      if (compared.has(other.item.id)) continue;
      compared.add(other.item.id);
      const otherAnswer = answerKey(other.item.answer);
      const sameAnswer = answer.length > 3 && !['true', 'false'].includes(answer)
        && (answer === otherAnswer || answer === answerKey(other.item.prompt) ||
          (otherAnswer.length > 3 && otherAnswer === answerKey(item.prompt)));
      const score = similarity(promptWords, other.words);
      if (sameAnswer || (Math.min(promptWords.size, other.words.size) >= 4 && score >= 0.7)) {
        candidates.push({ id: item.id, otherId: other.item.id, reference: item.reference,
          reason: sameAnswer ? 'Overlapping passage and matching answer' : 'Overlapping passage and similar prompt' });
      }
    }
    // Parallel accounts can describe the same fact in different passages.
    // Require both a matching answer and substantial prompt overlap for these leads.
    if (answer.length > 3 && !['true', 'false'].includes(answer) && promptWords.size >= 3) {
      for (const other of answers.get(answer) ?? []) {
        if ((item.legacy && other.item.legacy) || compared.has(other.item.id)) continue;
        let shared = 0;
        for (const word of promptWords) if (other.words.has(word)) shared++;
        if (shared >= 3 && similarity(promptWords, other.words) >= 0.6) {
          candidates.push({ id: item.id, otherId: other.item.id, reference: item.reference,
            reason: 'Similar prompt and answer in another passage' });
        }
      }
      const previous = answers.get(answer) ?? [];
      previous.push({ item, words: promptWords });
      answers.set(answer, previous);
    }
    for (const location of locations) {
      const previous = index.get(location.chapter) ?? [];
      previous.push({ item, span: location, words: promptWords });
      index.set(location.chapter, previous);
    }
  }
  return candidates;
}

export function legacyItems(): CandidateItem[] {
  const dir = join(process.cwd(), 'data/questions');
  return readdirSync(dir).filter(file => file.endsWith('.json')).flatMap(file => {
    const rows = JSON.parse(readFileSync(join(dir, file), 'utf8')) as {
      id?: string; question?: string; scriptureReference?: string;
      options?: { id: string; text: string }[]; correctOptionId?: string;
      matchPairs?: { left: string; right: string; reference?: string }[];
    }[];
    return rows.flatMap((row, i): CandidateItem[] => {
      const id = 'legacy:' + file + ':' + (row.id ?? i);
      const reference = row.scriptureReference ?? '';
      const out: CandidateItem[] = [];
      if (row.question && reference) out.push({
        id, reference, prompt: row.question, kind: 'quiz', legacy: true,
        answer: row.options?.find(option => option.id === row.correctOptionId)?.text ?? '',
      });
      if (Array.isArray(row.matchPairs)) row.matchPairs.forEach((pair, n) => {
        if (typeof pair.left === 'string' && typeof pair.right === 'string') out.push({
          id: id + ':' + n, reference: pair.reference ?? reference, prompt: pair.left,
          answer: pair.right, kind: 'pair', legacy: true,
        });
      });
      return out;
    });
  });
}

if (process.argv[1]?.endsWith('semantic-candidates.ts')) {
  const root = join(process.cwd(), 'content/bible-quest');
  const items = ['ot', 'nt', 'quiz', 'pairs', 'match-pairs'].flatMap(dir => {
    try {
      return readdirSync(join(root, dir), { recursive: true, encoding: 'utf8' })
        .filter(file => file.endsWith('.json'))
        .flatMap(file => JSON.parse(readFileSync(join(root, dir, file), 'utf8')) as ContentItem[]);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return [];
      throw error;
    }
  });
  console.log(JSON.stringify({ note: 'Review leads only. Check the actual passage and learning objective.', candidates: findSemanticCandidates([...legacyItems(), ...items.map(candidateItem)]) }, null, 2));
}

import { itemSchema, normalize, reviewSchema, type ContentItem, type Review } from './schema';
import { hasReference } from './scripture';
import { canonBook } from './canon';
import { candidateItem, findSemanticCandidates, type CandidateItem } from './semantic-candidates';

export type Batch = { file: string; records: unknown };
export type Entry = { file: string; item: ContentItem };
export type Issue = { file: string; id: string; message: string };
export type Validation = {
  entries: Entry[]; reviews: Map<string, Review>; errors: Issue[]; possibleDuplicates: Issue[];
  semanticChecks: Map<string, string[]>;
};

export function unresolvedSemanticChecks(id: string, validation: Validation): string[] {
  const checked = new Set(validation.reviews.get(id)?.checkedAgainst ?? []);
  return (validation.semanticChecks.get(id) ?? []).filter(other => !checked.has(other));
}

// A review decision can only approve an item after any duplicate flags are cleared.
export function effectiveReviewStatus(item: ContentItem, validation: Validation, flagged: Set<string>): Review['status'] {
  const review = validation.reviews.get(item.id);
  if (item.reviewStatus === 'rejected' || review?.status === 'rejected' || review?.duplicateCheck === 'duplicate') return 'rejected';
  if (!review || (flagged.has(item.id) && review.duplicateCheck !== 'distinct') ||
    unresolvedSemanticChecks(item.id, validation).length) return 'pending';
  return review.status;
}

const stopWords = new Set(['the', 'and', 'that', 'was', 'were', 'did', 'does', 'what', 'who', 'where', 'when', 'why', 'how', 'his', 'her', 'for', 'with', 'from', 'into', 'which', 'their', 'theirs', 'had', 'has', 'have', 'this', 'were', 'are', 'him', 'them', 'its']);
const tokens = (s: string) => new Set(normalize(s).split(' ').filter(w => w.length > 2 && !stopWords.has(w)));
const pairKey = (left: string, right: string) => [normalize(left), normalize(right)].sort().join(' | ');
export const sideKey = (s: string) => normalize(s).replace(/^(the|an|a) /, '');
function similarity(a: Set<string>, b: Set<string>) {
  let shared = 0;
  for (const token of a) if (b.has(token)) shared++;
  return shared / (a.size + b.size - shared || 1);
}

export function validateContent(batches: Batch[], rawReviews: unknown, legacyQuestions: string[] = [], legacyPairs: { left: string; right: string }[] = [], legacyCandidates?: CandidateItem[]): Validation {
  const errors: Issue[] = [], possibleDuplicates: Issue[] = [], entries: Entry[] = [];
  const semanticChecks = new Map<string, string[]>();
  const reviews = new Map<string, Review>();
  if (!Array.isArray(rawReviews)) errors.push({ file: 'reviews', id: '', message: 'Review ledger must be an array' });
  else for (const raw of rawReviews) {
    const parsed = reviewSchema.safeParse(raw);
    if (!parsed.success) { errors.push({ file: 'reviews', id: '', message: parsed.error.message }); continue; }
    const r = parsed.data;
    if (reviews.has(r.id)) errors.push({ file: 'reviews', id: r.id, message: 'Duplicate review' });
    else reviews.set(r.id, r);
  }
  const ids = new Set<string>(), facts = new Map<string, string>(), exact = new Map<string, string>();
  const legacy = new Set(legacyQuestions.map(normalize));
  const legacyPairKeys = new Set(legacyPairs.map(p => pairKey(p.left, p.right)));
  // Inverted index limits comparison to questions sharing uncommon words.
  const index = new Map<string, number[]>(), questionTokens: Set<string>[] = [];
  const questionIds: string[] = [];
  const indexQuestion = (question: string, id: string) => {
    const current = tokens(question);
    const n = questionTokens.length;
    questionTokens.push(current); questionIds.push(id);
    for (const token of current) {
      const list = index.get(token) ?? [];
      list.push(n); index.set(token, list);
    }
  };
  legacyQuestions.forEach((q, i) => indexQuestion(q, 'legacy question ' + (i + 1)));
  const pairIndex = new Map<string, { other: string; id: string }[]>();
  const indexPair = (left: string, right: string, id: string) => {
    for (const [side, other] of [[left, right], [right, left]]) {
      const key = sideKey(side);
      const list = pairIndex.get(key) ?? [];
      list.push({ other: sideKey(other), id }); pairIndex.set(key, list);
    }
  };
  legacyPairs.forEach((p, i) => indexPair(p.left, p.right, 'legacy pair ' + (i + 1)));
  for (const { file, records } of batches) {
    if (!Array.isArray(records)) { errors.push({ file, id: '', message: 'Batch must be an array' }); continue; }
    for (const raw of records) {
      const parsed = itemSchema.safeParse(raw);
      const id = raw && typeof raw === 'object' && 'id' in raw ? String(raw.id) : '';
      if (!parsed.success) { errors.push({ file, id, message: parsed.error.message }); continue; }
      const item = parsed.data;
      const error = (message: string) => errors.push({ file, id: item.id, message });
      if (ids.has(item.id)) error('Duplicate ID');
      ids.add(item.id);
      if (!hasReference(item.reference)) error('Scripture reference not found in WEB');
      const book = canonBook(item.book);
      if (!book || !item.reference.startsWith(item.book + ' ')) error('Book does not match Scripture reference');
      if (book && book.testament !== item.testament) error('Testament does not match book');
      const sourceChapter = item.sourceUrl.match(/^https:\/\/(?:www\.)?ebible\.org\/engwebp\/([A-Z0-9]{3})(\d+)\.htm(?:$|[?#])/);
      const referenceChapter = item.reference.match(/\s(\d+):/)?.[1]
        ?? (book && ['OBA', 'PHM', '2JN', '3JN', 'JUD'].includes(book.code) ? '1' : undefined);
      if (!sourceChapter || !book || sourceChapter[1] !== book.code || Number(sourceChapter[2]) !== Number(referenceChapter))
        error('Source chapter does not match Scripture reference');
      const factKey = item.kind + ':' + normalize(item.factId);
      const oldFact = facts.get(factKey);
      if (oldFact) error('Repeated fact in same format: ' + oldFact);
      else facts.set(factKey, item.id);
      const phrase = item.kind === 'quiz' ? normalize(item.question) : pairKey(item.left, item.right);
      const key = item.kind + ':' + phrase;
      const previous = exact.get(key);
      if (previous) error('Duplicate content: ' + previous);
      else exact.set(key, item.id);
      if (item.kind === 'quiz' && legacy.has(phrase)) error('Question duplicates existing bank');
      if (item.kind === 'pair' && legacyPairKeys.has(phrase)) error('Pair duplicates existing bank');
      if (item.kind === 'quiz') {
        const current = tokens(item.question);
        const candidates = new Set<number>();
        for (const token of current) for (const i of index.get(token) ?? []) candidates.add(i);
        for (const i of candidates) {
          if (current.size >= 5 && questionTokens[i].size >= 5 && similarity(current, questionTokens[i]) >= 0.78)
            possibleDuplicates.push({ file, id: item.id, message: 'Similar wording to ' + questionIds[i] });
        }
        indexQuestion(item.question, item.id);
      } else {
        for (const [side, other] of [[item.left, item.right], [item.right, item.left]]) {
          for (const prior of pairIndex.get(sideKey(side)) ?? []) {
            const target = sideKey(other);
            const a = tokens(target), b = tokens(prior.other);
            if (target === prior.other || (a.size >= 3 && b.size >= 3 && similarity(a, b) >= 0.8))
              possibleDuplicates.push({ file, id: item.id, message: 'Similar relationship to ' + prior.id });
          }
        }
        indexPair(item.left, item.right, item.id);
      }
      entries.push({ file, item });
    }
  }
  // Cross-format checks catch a quiz and a pair asking for the same fact.
  // A matching answer in the same passage is a review signal, not proof.
  const quizzesByReference = new Map<string, Extract<ContentItem, { kind: 'quiz' }>[]>();
  const referenceKey = (ref: string) => normalize(ref).replace(/\b(\d+) (\d+)\b/g, '$1 $2');
  for (const { item } of entries) if (item.kind === 'quiz') {
    const key = referenceKey(item.reference);
    const list = quizzesByReference.get(key) ?? [];
    list.push(item); quizzesByReference.set(key, list);
  }
  for (const { file, item } of entries) if (item.kind === 'pair') {
    for (const quiz of quizzesByReference.get(referenceKey(item.reference)) ?? []) {
      const answer = sideKey(quiz.options[quiz.correctIndex]);
      const sides = [sideKey(item.left), sideKey(item.right)];
      if (answer.length > 3 && sides.includes(answer)) {
        possibleDuplicates.push({ file, id: item.id, message: 'Cross-format answer matches ' + quiz.id });
      }
    }
  }
  for (const id of reviews.keys()) if (!ids.has(id)) errors.push({ file: 'reviews', id, message: 'Review refers to unknown item' });
  if (legacyCandidates) {
    const files = new Map(entries.map(({ item, file }) => [item.id, file]));
    // Compare drafts against approved work, never the other way around.
    const ordered = [...entries].sort((a, b) =>
      Number(reviews.get(b.item.id)?.status === 'approved') - Number(reviews.get(a.item.id)?.status === 'approved'));
    for (const lead of findSemanticCandidates([...legacyCandidates, ...ordered.map(({ item }) => candidateItem(item))])) {
      const file = files.get(lead.id);
      if (file) {
        possibleDuplicates.push({ file, id: lead.id, message: lead.reason + ': ' + lead.otherId });
        const checks = semanticChecks.get(lead.id) ?? [];
        checks.push(lead.otherId); semanticChecks.set(lead.id, checks);
      }
    }
  }
  return { entries, reviews, errors, possibleDuplicates, semanticChecks };
}

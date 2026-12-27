import { randomInt } from 'node:crypto';

export type MatchingPair = {
  left: string; right: string; explanation?: string; reference?: string;
};

const normalized = (text: string) => text.normalize('NFKC').toLowerCase()
  .replace(/[^\p{L}\p{N}]+/gu, ' ').trim().replace(/^(the|an|a) /, '');

export function readMatchingPairs(value: unknown): MatchingPair[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item: unknown) => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) return [];
    const p = item as Record<string, unknown>;
    if (typeof p.left !== 'string' || typeof p.right !== 'string' || !p.left.trim() || !p.right.trim()) return [];
    return [{
      left: p.left.trim(), right: p.right.trim(),
      ...(typeof p.explanation === 'string' && { explanation: p.explanation }),
      ...(typeof p.reference === 'string' && { reference: p.reference }),
    }];
  });
}

export function uniqueMatchingPairs(rows: { match_pairs: unknown }[], count: number, shuffle: <T>(items: T[]) => T[]) {
  if (count <= 0) return [];
  const distinct = (candidates: MatchingPair[]) => {
    const pairs: MatchingPair[] = [], seen = new Set<string>();
    for (const pair of candidates) {
      const left = normalized(pair.left), right = normalized(pair.right);
      if (!left || !right || left === right || seen.has(left) || seen.has(right)) continue;
      seen.add(left); seen.add(right); pairs.push(pair);
      if (pairs.length === count) break;
    }
    return pairs;
  };
  // Prefer a single authored board when it has enough distinct pairs.
  const candidates = shuffle(rows).map(row => shuffle(readMatchingPairs(row.match_pairs)));
  for (const row of candidates) {
    const unique = distinct(row);
    if (unique.length >= count) return unique;
  }
  return distinct(candidates.flat());
}

export function sampleOffsets(total: number, size: number, maxWindows: number) {
  if (total <= size) return [0];
  const offsets = new Set<number>();
  const windows = Math.min(maxWindows, Math.ceil(total / size));
  while (offsets.size < windows) offsets.add(randomInt(total - size + 1));
  return [...offsets];
}

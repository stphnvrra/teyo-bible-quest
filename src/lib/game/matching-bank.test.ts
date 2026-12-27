import { describe, expect, it } from 'vitest';
import { readMatchingPairs, sampleOffsets, uniqueMatchingPairs } from './matching-bank';

const unchanged = <T,>(items: T[]) => [...items];

describe('matching bank sampling', () => {
  it('keeps authored feedback and rejects malformed pairs', () => {
    expect(readMatchingPairs([null, {}, { left: ' A ', right: ' B ', explanation: 'Context', reference: 'John 1:1' }]))
      .toEqual([{ left: 'A', right: 'B', explanation: 'Context', reference: 'John 1:1' }]);
  });
  it('prefers a complete authored board and removes duplicate sides', () => {
    const rows = [
      { match_pairs: [{ left: 'A', right: '1' }, { left: 'a', right: '2' }] },
      { match_pairs: [{ left: 'B', right: '3' }, { left: 'C', right: '4' }, { left: 'D', right: '5' }] },
    ];
    expect(uniqueMatchingPairs(rows, 3, unchanged).map(p => p.left)).toEqual(['B', 'C', 'D']);
    expect(uniqueMatchingPairs(rows, 5, unchanged)).toHaveLength(4);
  });
  it('rejects normalized duplicates and sides repeated across columns', () => {
    const rows = [{ match_pairs: [
      { left: 'The Ark', right: 'Noah' },
      { left: 'NOAH!', right: 'Flood' },
      { left: 'Ark', right: 'Other' },
      { left: 'Moses', right: 'Egypt' },
    ] }];
    expect(uniqueMatchingPairs(rows, 4, unchanged).map(p => p.left)).toEqual(['The Ark', 'Moses']);
  });
  it('keeps sample windows inside the available range', () => {
    expect(sampleOffsets(3, 16, 3)).toEqual([0]);
    const offsets = sampleOffsets(100, 16, 3);
    expect(new Set(offsets).size).toBe(3);
    expect(offsets.every(n => n >= 0 && n + 16 <= 100)).toBe(true);
  });
});

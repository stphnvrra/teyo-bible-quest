import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { prepareRows } from '../../scripts/content/import-sql';
import { validateContent } from '../../scripts/content/validation';
import { readMatchingPairs } from './game/matching-bank';
import { serializeAttempt } from './game/serialize-attempt';

const read = (file: string) => JSON.parse(readFileSync('content/bible-quest/' + file, 'utf8'));

describe('reviewed content in game payloads', () => {
  it('exports real quiz formats without exposing answer keys before submission', () => {
    const file = 'nt/nt-matthew-039.json';
    const validation = validateContent([{ file, records: read(file) }], read('reviews-matthew-039.json'));
    const rows = prepareRows(validation).rows.map(r => r.row);
    for (const type of ['multiple_choice', 'true_false', 'fill_blank']) {
      const row = rows.find(r => r.type === type);
      expect(row).toBeDefined();
      if (!row) continue;
      const round = serializeAttempt({
        kind: 'quiz', sessionId: 'test', mode: 'quiz', level: 1, totalXp: 0,
        payload: [row], progress: {}, selections: {}, boardOrder: null,
      });
      expect(round).toHaveProperty('questions.0.type', type);
      expect(round).not.toHaveProperty('questions.0.correct_option_id');
      expect(round).not.toHaveProperty('questions.0.correct_fill_blank_index');
      expect(round).not.toHaveProperty('questions.0.explanation');
      expect(row.explanation.length).toBeGreaterThan(20);
    }
  });

  it('exports a playable board while keeping its feedback private until a match', () => {
    const file = 'pairs/pairs-chronicles-037.json';
    const validation = validateContent([{ file, records: read(file) }], read('reviews-chronicles-037.json'));
    const board = prepareRows(validation).rows.find(r => r.row.type === 'match_pairs')?.row;
    expect(board).toBeDefined();
    if (!board) return;
    const pairs = readMatchingPairs(board.match_pairs);
    expect(pairs).toHaveLength(6);
    expect(pairs.every(p => p.explanation && p.reference)).toBe(true);
    const payload = pairs.map((p, i) => ({ ...p, leftId: 'l' + i, rightId: 'r' + i }));
    const round = serializeAttempt({
      kind: 'matching', sessionId: 'test', mode: 'matching', level: 1, totalXp: 0,
      payload, progress: {}, selections: {}, boardOrder: ['r5', 'r4', 'r3', 'r2', 'r1', 'r0'],
    });
    expect(round).toHaveProperty('rightItems.0.id', 'r5');
    expect(JSON.stringify(round)).not.toContain('explanation');
    expect(JSON.stringify(round)).not.toContain('reference');
    expect(round).toHaveProperty('matches', {});
  });
});

import { describe, expect, it, vi } from 'vitest';
import { mergedHistoryWindow } from './history-window';

type Row = { id: string; started_at: string | null };

function source(rows: Row[]) {
  return vi.fn(async (from: number, to: number, count: boolean) => ({
    data: rows.slice(from, to + 1),
    count: count ? rows.length : null,
    error: null,
  }));
}

function rows(prefix: string, size: number, phase: number): { id: string; started_at: string }[] {
  return Array.from({ length: size }, (_, index) => ({
    id: `${prefix}${String(index).padStart(3, '0')}`,
    started_at: `2027-01-01T00:00:${String(30 - Math.floor(index / 2) - phase).padStart(2, '0')}.00000${1 - index % 2}Z`,
  }));
}

describe('mergedHistoryWindow', () => {
  it('paginates the combined timeline across uneven, empty, tied and microsecond timestamps', async () => {
    for (let q = 0; q <= 8; q++) {
      for (let m = 0; m <= 8; m++) {
        const quizzes = rows('q', q, 0);
        const matches = rows('m', m, 1);
        const expected = [
          ...quizzes.map(row => ({ ...row, type: 'quiz' as const })),
          ...matches.map(row => ({ ...row, type: 'matching' as const })),
        ].sort((a, b) => b.started_at.localeCompare(a.started_at) ||
          (a.type === b.type ? a.id.localeCompare(b.id) : a.type === 'quiz' ? -1 : 1));
        for (let offset = 0; offset <= q + m + 1; offset++) {
          for (const limit of [1, 3, 10]) {
            const page = await mergedHistoryWindow(source(quizzes), source(matches), offset, limit);
            expect(page).toEqual({
              data: expected.slice(offset, offset + limit),
              total: q + m,
              hasMore: offset + limit < q + m,
            });
          }
        }
      }
    }
  });

  it('fails when either source fails, including after the count query', async () => {
    const good = source(rows('q', 2, 0));
    const bad = vi.fn(async () => ({ data: null, count: null, error: new Error('database') }));
    await expect(mergedHistoryWindow(good, bad, 0, 1)).rejects.toThrow('HISTORY_FETCH_FAILED');
    const failsLater = vi.fn(async (_from: number, _to: number, count: boolean) =>
      count ? { data: rows('m', 2, 0).slice(0, 1), count: 2, error: null } :
        { data: null, count: null, error: new Error('database') });
    await expect(mergedHistoryWindow(good, failsLater, 0, 1)).rejects.toThrow('HISTORY_FETCH_FAILED');
  });

  it('places legacy rows without a timestamp after dated rows', async () => {
    const quiz = source([{ id: 'q1', started_at: '2027-01-01T00:00:00Z' }, { id: 'q2', started_at: null }]);
    const matching = source([{ id: 'm1', started_at: '2027-01-02T00:00:00Z' }, { id: 'm2', started_at: null }]);
    const page = await mergedHistoryWindow(quiz, matching, 0, 4);
    expect(page.data.map(row => row.id)).toEqual(['m1', 'q1', 'q2', 'm2']);
  });

  it('uses logarithmic queries and bounded ranges for a deep offset', async () => {
    const make = (prefix: string, parity: number) => Array.from({ length: 10000 }, (_, i) => ({
      id: `${prefix}${String(i).padStart(5, '0')}`,
      started_at: new Date(Date.UTC(2027, 0, 1) - (i * 2 + parity) * 1000).toISOString(),
    }));
    const quiz = source(make('q', 0));
    const matching = source(make('m', 1));
    const page = await mergedHistoryWindow(quiz, matching, 17001, 20);
    expect(page.total).toBe(20000);
    expect(page.data).toHaveLength(20);
    expect(quiz.mock.calls.length + matching.mock.calls.length).toBeLessThan(40);
    for (const [from, to] of [...quiz.mock.calls, ...matching.mock.calls]) expect(to - from).toBeLessThan(20);
  });
});

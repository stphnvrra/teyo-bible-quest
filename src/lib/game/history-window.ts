type HistoryRow = { id: string; started_at: string | null };
type Page<T> = { data: T[] | null; count: number | null; error: unknown };
type FetchPage<T> = (from: number, to: number, count: boolean) => PromiseLike<Page<T>>;
type Kind = 'quiz' | 'matching';

// Postgres timestamps can have microsecond precision. Preserve it when two
// rows fall within the same JavaScript millisecond.
function timestampRemainder(value: string) {
  return (value.match(/\.(\d+)(?:Z|[+-]\d\d:\d\d)$/)?.[1] ?? '').padEnd(6, '0').slice(3, 6);
}

function compare(a: HistoryRow & { type: Kind }, b: HistoryRow & { type: Kind }) {
  // Legacy rows can have a null started_at. Queries use NULLS LAST.
  if (a.started_at === null && b.started_at !== null) return 1;
  if (b.started_at === null && a.started_at !== null) return -1;
  if (a.started_at !== null && b.started_at !== null) {
    const time = Date.parse(b.started_at) - Date.parse(a.started_at);
    if (time) return time;
    const fraction = timestampRemainder(b.started_at).localeCompare(timestampRemainder(a.started_at));
    if (fraction) return fraction;
  }
  if (a.type !== b.type) return a.type === 'quiz' ? -1 : 1;
  return a.id.localeCompare(b.id);
}

async function read<T>(fetchPage: FetchPage<T>, from: number, to: number, count = false) {
  const page = await fetchPage(from, to, count);
  if (page.error || (count && page.count === null)) throw new Error('HISTORY_FETCH_FAILED');
  return { rows: page.data ?? [], total: page.count ?? 0 };
}

/**
 * Merge two independently paginated timelines. Find the position of the
 * requested offset by binary search so a large offset does not download the
 * entire history. Each source must sort by started_at DESC NULLS LAST, id ASC.
 */
export async function mergedHistoryWindow<A extends HistoryRow, B extends HistoryRow>(
  quiz: FetchPage<A>, matching: FetchPage<B>, offset: number, limit: number,
) {
  const [q, m] = await Promise.all([read(quiz, 0, 0, true), read(matching, 0, 0, true)]);
  const total = q.total + m.total;
  if (offset >= total) return { data: [], total, hasMore: false };
  let low = Math.max(0, offset - m.total);
  let high = Math.min(offset, q.total);
  let quizOffset = 0;
  let found = false;
  while (low <= high) {
    const a = Math.floor((low + high) / 2);
    const b = offset - a;
    const [qs, ms] = await Promise.all([
      q.total ? read(quiz, Math.max(0, a - 1), Math.min(q.total - 1, a)) : Promise.resolve({ rows: [] as A[] }),
      m.total ? read(matching, Math.max(0, b - 1), Math.min(m.total - 1, b)) : Promise.resolve({ rows: [] as B[] }),
    ]);
    const leftA = a > 0 ? qs.rows[0] : undefined;
    const rightA = a < q.total ? qs.rows[a > 0 ? 1 : 0] : undefined;
    const leftB = b > 0 ? ms.rows[0] : undefined;
    const rightB = b < m.total ? ms.rows[b > 0 ? 1 : 0] : undefined;
    if ((a > 0 && !leftA) || (a < q.total && !rightA) ||
        (b > 0 && !leftB) || (b < m.total && !rightB)) throw new Error('HISTORY_FETCH_FAILED');
    if (leftA && rightB && compare({ ...leftA, type: 'quiz' }, { ...rightB, type: 'matching' }) > 0) {
      high = a - 1;
    } else if (leftB && rightA && compare({ ...leftB, type: 'matching' }, { ...rightA, type: 'quiz' }) > 0) {
      low = a + 1;
    } else {
      quizOffset = a;
      found = true;
      break;
    }
  }
  if (!found) throw new Error('HISTORY_FETCH_FAILED');
  const matchingOffset = offset - quizOffset;
  const [quizzes, matches] = await Promise.all([
    quizOffset < q.total ? read(quiz, quizOffset, Math.min(q.total - 1, quizOffset + limit - 1)) : Promise.resolve({ rows: [] as A[] }),
    matchingOffset < m.total ? read(matching, matchingOffset, Math.min(m.total - 1, matchingOffset + limit - 1)) : Promise.resolve({ rows: [] as B[] }),
  ]);
  const data = [
    ...quizzes.rows.map(row => ({ ...row, type: 'quiz' as const })),
    ...matches.rows.map(row => ({ ...row, type: 'matching' as const })),
  ].sort(compare).slice(0, limit);
  if (data.length < Math.min(limit, total - offset)) throw new Error('HISTORY_FETCH_FAILED');
  return { data, total, hasMore: offset + limit < total };
}

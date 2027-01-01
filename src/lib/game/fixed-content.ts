/** Validate the ordered snapshots returned by the fixed-level selector. */
export function orderedFixedContent(rows: unknown, expected: number): Record<string, unknown>[] | null {
  if (!Array.isArray(rows) || rows.length !== expected) return null;
  const ordered: Record<string, unknown>[] = [];
  for (let i = 0; i < rows.length; i++) {
    const row: unknown = rows[i];
    if (!row || typeof row !== 'object' || !('position' in row) || !('content' in row)) return null;
    if (row.position !== i + 1 || !row.content || typeof row.content !== 'object' || Array.isArray(row.content)) return null;
    ordered.push(row.content as Record<string, unknown>);
  }
  return ordered;
}

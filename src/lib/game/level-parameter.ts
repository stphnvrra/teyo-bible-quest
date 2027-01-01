/** Parse a URL level without imposing a client-side maximum on published levels. */
export function parseQuestLevel(value: string | null): number | undefined {
  const level = Number(value);
  return Number.isSafeInteger(level) && level > 0 && level <= 2147483647 ? level : undefined;
}

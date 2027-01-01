import { describe, expect, it } from 'vitest';
import { parseQuestLevel } from './level-parameter';

describe('level URL parameter', () => {
  it('supports published levels beyond the old five-level limit', () => {
    expect(parseQuestLevel('1000')).toBe(1000);
    expect(parseQuestLevel('6')).toBe(6);
  });
  it('rejects invalid, fractional and out-of-range values', () => {
    for (const value of [null, '', '-1', '1.5', 'NaN', '2147483648']) expect(parseQuestLevel(value)).toBeUndefined();
  });
});

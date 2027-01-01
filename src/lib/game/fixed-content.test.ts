import { describe, expect, it } from 'vitest';
import { orderedFixedContent } from './fixed-content';

describe('fixed quest content', () => {
  it('accepts complete ordered snapshots and preserves the stored content', () => {
    expect(orderedFixedContent([
      { position: 1, content: { id: 'one' } },
      { position: 2, content: { id: 'two' } },
    ], 2)).toEqual([{ id: 'one' }, { id: 'two' }]);
  });

  it('rejects missing, duplicate, out of order or malformed snapshots', () => {
    expect(orderedFixedContent(null, 2)).toBeNull();
    expect(orderedFixedContent([{ position: 1, content: {} }], 2)).toBeNull();
    expect(orderedFixedContent([{ position: 1, content: {} }, { position: 1, content: {} }], 2)).toBeNull();
    expect(orderedFixedContent([{ position: 2, content: {} }, { position: 1, content: {} }], 2)).toBeNull();
    expect(orderedFixedContent([{ position: 1, content: [] }], 1)).toBeNull();
  });
});

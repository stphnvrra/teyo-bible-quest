import { describe, expect, it } from 'vitest';
import { devotionalMessages, selectDevotionalIndex } from './devotional-messages';

describe('devotional reflections', () => {
  it('has unique, concise, safe messages with references', () => {
    expect(devotionalMessages.length).toBeGreaterThanOrEqual(30);
    expect(new Set(devotionalMessages.map(m => m.id)).size).toBe(devotionalMessages.length);
    expect(new Set(devotionalMessages.map(m => m.message)).size).toBe(devotionalMessages.length);
    for (const item of devotionalMessages) {
      expect(item.message.length).toBeGreaterThan(0);
      expect(item.message.length).toBeLessThanOrEqual(80);
      expect(item.message).not.toMatch(/[<>]/);
      expect(item.reference).toMatch(/^(?:[1-3] )?[A-Za-z]+(?: [A-Za-z]+)* \d+(?::\d+)?$/);
      expect(item.kind).toBe('reflection');
    }
    expect(devotionalMessages.find(m => m.id === 'shepherd')).toMatchObject({ reference: 'Psalm 23:1', theme: 'Trust' });
    for (const message of ['Glory to God!', 'Hallelujah!', 'Jesus is the Lamb of God.', 'God is good.']) {
      expect(devotionalMessages.some(m => m.message === message)).toBe(true);
    }
  });

  it('selects valid entries without immediately repeating', () => {
    for (let previous = 0; previous < devotionalMessages.length; previous++) {
      for (const random of [0, .25, .5, .999999]) {
        const selected = selectDevotionalIndex(previous, () => random);
        expect(selected).toBeGreaterThanOrEqual(0);
        expect(selected).toBeLessThan(devotionalMessages.length);
        expect(selected).not.toBe(previous);
      }
    }
    expect(selectDevotionalIndex(null, () => 0)).toBe(0);
  });
});

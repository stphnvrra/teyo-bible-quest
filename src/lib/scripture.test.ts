import { describe, expect, it } from 'vitest';
import { getPassage, hasReference } from '../../scripts/content/scripture';

describe('offline WEBP references', () => {
  it('reads canonical passages and aliases', () => {
    expect(getPassage('John 2:1-3')).toContain('Cana');
    expect(getPassage('Gen 1:1')).toContain('heavens and the earth');
    expect(getPassage('Jude 9')).toContain('Michael');
    expect(getPassage('Acts 8:36-39')).toContain('water');
    expect(getPassage('Acts 8:37')).toBeNull();
    expect(getPassage('Acts 12:25; Acts 13:5')).toContain('Barnabas');
    expect(getPassage('John 2:25-3:2')).toContain('Nicodemus');
  });
  it('rejects nonexistent and malformed references', () => {
    for (const ref of ['John 999:1', 'John 2:99', 'John 2:5-1', 'Not a book 1:1', '', 'John 0:1', 'John 2:0', 'Genesis 1:1; John 2:1-0', 'John 2:1-0:2']) {
      expect(hasReference(ref), ref).toBe(false);
    }
  });
});

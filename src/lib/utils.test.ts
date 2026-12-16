import { describe, it, expect, vi } from 'vitest';
import {
  cn,
  formatDate,
  formatRelativeTime,
  calculateLevel,
  xpForNextLevel,
  generateId,
  shuffleArray,
  debounce,
  formatNumber,
  truncate,
  getInitials,
  sleep,
  retryWithBackoff,
  isValidEmail,
  isValidUsername,
  validatePassword,
  deepClone,
  omit,
  pick,
  groupBy,
  multiSort,
} from './utils';

describe('Utility Functions', () => {
  describe('cn', () => {
    it('joins class names', () => {
      expect(cn('a', 'b', 'c')).toBe('a b c');
    });

    it('handles conditional classes', () => {
      expect(cn('base', true && 'conditional', false && 'not-included')).toBe('base conditional');
    });

    it('merges tailwind classes', () => {
      expect(cn('p-2', 'p-4')).toBe('p-4');
    });
  });

  describe('formatDate', () => {
    it('formats date string', () => {
      expect(formatDate('2026-12-15')).toContain('Dec');
      expect(formatDate('2026-12-15')).toContain('15');
      expect(formatDate('2026-12-15')).toContain('2026');
    });

    it('formats Date object', () => {
      const date = new Date('2026-12-15');
      expect(formatDate(date)).toContain('Dec');
    });
  });

  describe('formatRelativeTime', () => {
    it('returns "just now" for recent times', () => {
      const now = new Date();
      expect(formatRelativeTime(now)).toBe('just now');
    });

    it('returns minutes ago', () => {
      const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);
      expect(formatRelativeTime(fiveMinutesAgo)).toBe('5m ago');
    });

    it('returns hours ago', () => {
      const twoHoursAgo = new Date(Date.now() - 2 * 60 * 60 * 1000);
      expect(formatRelativeTime(twoHoursAgo)).toBe('2h ago');
    });

    it('returns days ago', () => {
      const threeDaysAgo = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000);
      expect(formatRelativeTime(threeDaysAgo)).toBe('3d ago');
    });

    it('falls back to date format for older times', () => {
      const twoWeeksAgo = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000);
      expect(formatRelativeTime(twoWeeksAgo)).toContain('Dec');
    });
  });

  describe('calculateLevel', () => {
    it('returns level 1 for 0 XP', () => {
      expect(calculateLevel(0)).toBe(1);
    });

    it('returns level 2 for 100 XP', () => {
      expect(calculateLevel(100)).toBe(2);
    });

    it('returns level 3 for 250 XP', () => {
      expect(calculateLevel(250)).toBe(3);
    });

    it('returns level 10 for 11000 XP', () => {
      expect(calculateLevel(11000)).toBe(10);
    });

    it('returns max level for very high XP', () => {
      expect(calculateLevel(100000)).toBe(10);
    });
  });

  describe('xpForNextLevel', () => {
    it('calculates progress correctly', () => {
      const result = xpForNextLevel(50);
      expect(result.current).toBe(50);
      expect(result.next).toBe(100);
      expect(result.progress).toBe(0.5);
    });

    it('handles level 10 (at threshold)', () => {
      const result = xpForNextLevel(11000);
      // At exactly 11000 XP, just reached level 10, progress within level is 0
      expect(result.current).toBe(0);
      expect(result.next).toBe(1000);
      expect(result.progress).toBe(0);
    });

    it('handles level 10 (mid-level)', () => {
      const result = xpForNextLevel(11500);
      // Halfway through level 10
      expect(result.current).toBe(500);
      expect(result.next).toBe(1000);
      expect(result.progress).toBe(0.5);
    });
  });

  describe('generateId', () => {
    it('generates valid UUID format', () => {
      const id = generateId();
      expect(id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
    });

    it('generates unique IDs', () => {
      const ids = new Set();
      for (let i = 0; i < 100; i++) {
        ids.add(generateId());
      }
      expect(ids.size).toBe(100);
    });
  });

  describe('shuffleArray', () => {
    it('shuffles array', () => {
      const arr = [1, 2, 3, 4, 5];
      const shuffled = shuffleArray(arr);
      expect(shuffled).toHaveLength(5);
      expect(shuffled.sort()).toEqual(arr.sort());
    });

    it('does not modify original array', () => {
      const arr = [1, 2, 3];
      shuffleArray(arr);
      expect(arr).toEqual([1, 2, 3]);
    });

    it('handles empty array', () => {
      expect(shuffleArray([])).toEqual([]);
    });
  });

  describe('debounce', () => {
    it('delays function execution', async () => {
      const fn = vi.fn();
      const debounced = debounce(fn, 50);
      
      debounced();
      debounced();
      debounced();
      
      expect(fn).not.toHaveBeenCalled();
      
      await new Promise(resolve => setTimeout(resolve, 60));
      
      expect(fn).toHaveBeenCalledTimes(1);
    });
  });

  describe('formatNumber', () => {
    it('formats numbers with commas', () => {
      expect(formatNumber(1000)).toBe('1,000');
      expect(formatNumber(1000000)).toBe('1,000,000');
      expect(formatNumber(42)).toBe('42');
    });
  });

  describe('truncate', () => {
    it('truncates long strings', () => {
      expect(truncate('hello world', 8)).toBe('hello...');
    });

    it('does not truncate short strings', () => {
      expect(truncate('hi', 10)).toBe('hi');
    });
  });

  describe('getInitials', () => {
    it('gets initials from name', () => {
      expect(getInitials('John Doe')).toBe('JD');
      expect(getInitials('John')).toBe('J');
      expect(getInitials('John Michael Doe')).toBe('JM');
    });
  });

  describe('sleep', () => {
    it('resolves after specified time', async () => {
      const start = Date.now();
      await sleep(50);
      expect(Date.now() - start).toBeGreaterThanOrEqual(40);
    });
  });

  describe('retryWithBackoff', () => {
    it('retries on failure', async () => {
      let attempts = 0;
      const fn = vi.fn().mockImplementation(() => {
        attempts++;
        if (attempts < 3) throw new Error('fail');
        return 'success';
      });

      const result = await retryWithBackoff(fn, 3, 10);
      expect(result).toBe('success');
      expect(attempts).toBe(3);
    });

    it('throws after max retries', async () => {
      const fn = vi.fn().mockRejectedValue(new Error('fail'));
      
      await expect(retryWithBackoff(fn, 3, 10)).rejects.toThrow('fail');
    });
  });

  describe('isValidEmail', () => {
    it('validates correct emails', () => {
      expect(isValidEmail('test@example.com')).toBe(true);
      expect(isValidEmail('user.name@domain.org')).toBe(true);
      expect(isValidEmail('user+tag@example.co.uk')).toBe(true);
    });

    it('rejects invalid emails', () => {
      expect(isValidEmail('invalid')).toBe(false);
      expect(isValidEmail('@example.com')).toBe(false);
      expect(isValidEmail('test@')).toBe(false);
      expect(isValidEmail('test@.com')).toBe(false);
    });
  });

  describe('isValidUsername', () => {
    it('validates correct usernames', () => {
      expect(isValidUsername('john')).toBe(true);
      expect(isValidUsername('john_doe')).toBe(true);
      expect(isValidUsername('john123')).toBe(true);
      expect(isValidUsername('john_doe_123')).toBe(true);
    });

    it('rejects invalid usernames', () => {
      expect(isValidUsername('jo')).toBe(false);
      expect(isValidUsername('john doe')).toBe(false);
      expect(isValidUsername('john@doe')).toBe(false);
      expect(isValidUsername('john!')).toBe(false);
      expect(isValidUsername('a'.repeat(21))).toBe(false);
    });
  });

  describe('validatePassword', () => {
    it('validates strong passwords', () => {
      const result = validatePassword('Password123');
      expect(result.valid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('rejects short passwords', () => {
      const result = validatePassword('Pass1');
      expect(result.valid).toBe(false);
      expect(result.errors).toContain('Password must be at least 8 characters');
    });

    it('rejects passwords without uppercase', () => {
      const result = validatePassword('password123');
      expect(result.valid).toBe(false);
      expect(result.errors).toContain('Password must contain at least one uppercase letter');
    });

    it('rejects passwords without lowercase', () => {
      const result = validatePassword('PASSWORD123');
      expect(result.valid).toBe(false);
      expect(result.errors).toContain('Password must contain at least one lowercase letter');
    });

    it('rejects passwords without numbers', () => {
      const result = validatePassword('Password');
      expect(result.valid).toBe(false);
      expect(result.errors).toContain('Password must contain at least one number');
    });
  });

  describe('deepClone', () => {
    it('creates deep copy', () => {
      const original = { a: 1, b: { c: 2 } };
      const cloned = deepClone(original);
      expect(cloned).toEqual(original);
      expect(cloned).not.toBe(original);
      expect(cloned.b).not.toBe(original.b);
    });
  });

  describe('omit', () => {
    it('removes specified keys', () => {
      const obj = { a: 1, b: 2, c: 3 };
      const result = omit(obj, ['b']);
      expect(result).toEqual({ a: 1, c: 3 });
    });
  });

  describe('pick', () => {
    it('picks specified keys', () => {
      const obj = { a: 1, b: 2, c: 3 };
      const result = pick(obj, ['a', 'c']);
      expect(result).toEqual({ a: 1, c: 3 });
    });
  });

  describe('groupBy', () => {
    it('groups array by key', () => {
      const arr = [
        { type: 'a', value: 1 },
        { type: 'b', value: 2 },
        { type: 'a', value: 3 },
      ];
      const result = groupBy(arr, 'type');
      expect(result).toEqual({
        a: [{ type: 'a', value: 1 }, { type: 'a', value: 3 }],
        b: [{ type: 'b', value: 2 }],
      });
    });
  });

  describe('multiSort', () => {
    it('sorts by multiple keys', () => {
      const arr = [
        { a: 2, b: 1 },
        { a: 1, b: 2 },
        { a: 1, b: 1 },
      ];
      const result = multiSort(arr, ['a', 'b']);
      expect(result).toEqual([
        { a: 1, b: 1 },
        { a: 1, b: 2 },
        { a: 2, b: 1 },
      ]);
    });

    it('supports descending order', () => {
      const arr = [{ a: 1 }, { a: 2 }, { a: 3 }];
      const result = multiSort(arr, [{ key: 'a', desc: true }]);
      expect(result).toEqual([{ a: 3 }, { a: 2 }, { a: 1 }]);
    });
  });
});
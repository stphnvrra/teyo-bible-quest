import { describe, expect, it } from 'vitest';
import { achievementEmblem } from './achievement-icon';
import { BibleEmblem, StreakEmblem, GoldMedal, ScholarEmblem, LevelEmblem, XpCoin } from './game-icons';

describe('achievement emblems', () => {
  it.each([
    ['First Lesson', 'play-circle', BibleEmblem],
    ['Daily Devotion', 'flame', StreakEmblem],
    ['Perfect Score', 'award', GoldMedal],
    ['Scholar', 'check-circle', ScholarEmblem],
    ['Level 5', 'star', LevelEmblem],
    ['XP Milestone', 'award', XpCoin],
  ])('maps %s to its emblem', (name, icon, expected) => {
    expect(achievementEmblem({ name, icon })).toBe(expected);
  });
});

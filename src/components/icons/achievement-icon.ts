import { BibleEmblem, AccuracyEmblem, StreakEmblem, LevelEmblem, GoldMedal, ScholarEmblem, XpCoin, TrophyEmblem, DailyEmblem, MatchingEmblem } from './game-icons';

const icons: Record<string, typeof TrophyEmblem> = {
  'play-circle': BibleEmblem, 'book-open': BibleEmblem, 'check-circle': AccuracyEmblem,
  flame: StreakEmblem, heart: BibleEmblem, users: MatchingEmblem, sparkles: XpCoin,
  quote: ScholarEmblem, lightbulb: StreakEmblem, award: GoldMedal, star: LevelEmblem,
};
export function achievementEmblem(achievement: { name: string; icon?: string | null }) {
  const name = achievement.name.toLowerCase();
  if (name.includes('perfect')) return GoldMedal;
  if (name.includes('scholar') || name.includes('sage') || name.includes('master')) return ScholarEmblem;
  if (name.includes('xp')) return XpCoin;
  if (name.includes('daily')) return achievement.icon === 'flame' ? StreakEmblem : DailyEmblem;
  if (name.includes('matching')) return MatchingEmblem;
  if (name.includes('top player')) return TrophyEmblem;
  return icons[achievement.icon ?? ''] ?? TrophyEmblem;
}


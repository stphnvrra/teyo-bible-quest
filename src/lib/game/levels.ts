export const QUEST_MODES = ['quiz', 'matching', 'daily_challenge', 'practice_mistakes'] as const;
export type QuestMode = typeof QUEST_MODES[number];
export const QUEST_LEVELS = [1, 2, 3, 4, 5] as const;
export const PASS_SCORE = 80;
export const levelDifficulty = (level: number) => level <= 2 ? 'easy' : level <= 4 ? 'medium' : 'hard';
export const matchingDifficulty = (level: number) => level >= 4 ? 'hard' : 'medium';
export const modeName: Record<QuestMode, string> = {
  quiz: 'Bible Trivia', matching: 'Match Pairs', daily_challenge: 'Daily Challenge', practice_mistakes: 'Practice Mistakes',
};

export const QUEST_MODES = ['quiz', 'matching', 'daily_challenge', 'practice_mistakes'] as const;
export type QuestMode = typeof QUEST_MODES[number];
export const PASS_SCORE = 80;
export const modeName: Record<QuestMode, string> = {
  quiz: 'Bible Trivia', matching: 'Match Pairs', daily_challenge: 'Daily Challenge', practice_mistakes: 'Practice Mistakes',
};

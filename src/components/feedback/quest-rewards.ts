import type { ToastInput } from './ToastProvider';

/** Only fields returned by the completed server transaction produce notifications. */
export type ConfirmedQuestRewards = {
  completionBonus?: number;
  unlockedLevel?: number;
  achievements?: { id: string; name: string; xpReward?: number }[];
};

export function notifyQuestRewards(notify: (toast: ToastInput) => void, sessionId: string, result: ConfirmedQuestRewards) {
  if (Number.isInteger(result.unlockedLevel) && result.unlockedLevel! >= 2 && result.unlockedLevel! <= 5) {
    notify({ kind: 'unlock', title: `Level ${result.unlockedLevel} unlocked`, message: 'Your next level is ready.', key: `quest-unlock:${sessionId}` });
  }
  if (typeof result.completionBonus === 'number' && result.completionBonus > 0) {
    notify({ kind: 'xp', title: `+${result.completionBonus} XP`, message: 'Level completion bonus earned.', key: `quest-bonus:${sessionId}` });
  }
  for (const achievement of result.achievements ?? []) {
    notify({ kind: 'achievement', title: 'Achievement unlocked', message: achievement.name, key: `achievement:${achievement.id}` });
  }
}

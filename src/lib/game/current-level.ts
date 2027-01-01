import { gameRpc } from './server';
import type { QuestMode } from './levels';

/** Bare game links should open the saved progression for that mode. */
export async function resolveQuestLevel(userId: string, mode: QuestMode, requested?: number) {
  if (requested !== undefined) return requested;
  const overview = await gameRpc('quest_overview', { p_user_id: userId }) as {
    modes?: { mode: string; level: number; maxLevel?: number }[];
  };
  const status = overview?.modes?.find(item => item.mode === mode);
  if (!status || !Number.isSafeInteger(status.level) || status.level < 1 || status.maxLevel === 0) {
    throw new Error('INVALID_LEVEL');
  }
  return status.level;
}

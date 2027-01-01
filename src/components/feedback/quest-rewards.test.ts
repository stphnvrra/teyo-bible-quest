import { describe, expect, it, vi } from 'vitest';
import { notifyQuestRewards } from './quest-rewards';

describe('confirmed quest rewards', () => {
  it('uses the actual completion bonus and newly awarded achievements', () => {
    const notify = vi.fn();
    notifyQuestRewards(notify, 'session-1', {
      completionBonus: 17,
      achievements: [{ id: 'badge-1', name: 'First Quest', xpReward: 25 }],
    });
    expect(notify).toHaveBeenCalledTimes(2);
    expect(notify).toHaveBeenCalledWith(expect.objectContaining({ kind: 'xp', title: '+17 XP', key: 'quest-bonus:session-1' }));
    expect(notify).toHaveBeenCalledWith(expect.objectContaining({ kind: 'achievement', message: 'First Quest', key: 'achievement:badge-1' }));
  });

  it('does not claim awards for a replay or infer unlocks from nextLevel', () => {
    const notify = vi.fn();
    const replay = { completionBonus: 0, achievements: [], nextLevel: 2 };
    notifyQuestRewards(notify, 'session-1', replay);
    expect(notify).not.toHaveBeenCalled();
  });

  it('announces only an explicit first unlock from the server', () => {
    const notify = vi.fn();
    notifyQuestRewards(notify, 'session-1', { unlockedLevel: 2 });
    expect(notify).toHaveBeenCalledWith(expect.objectContaining({
      kind: 'unlock', title: 'Level 2 unlocked', key: 'quest-unlock:session-1',
    }));
    notify.mockClear();
    notifyQuestRewards(notify, 'session-1', { unlockedLevel: 99 });
    expect(notify).not.toHaveBeenCalled();
  });
});

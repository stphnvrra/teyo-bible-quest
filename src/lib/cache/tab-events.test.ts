import { describe, expect, it, vi } from 'vitest';
import { notifyPlayerTabs, PLAYER_EVENT_KEY, subscribePlayerTabs } from './tab-events';

describe('player tab events', () => {
  it('publishes only a signal and nonce', () => {
    const setItem = vi.spyOn(localStorage, 'setItem');
    notifyPlayerTabs('changed');
    const [key, value] = setItem.mock.calls.at(-1)!;
    expect(key).toBe(PLAYER_EVENT_KEY);
    expect(Object.keys(JSON.parse(value)).sort()).toEqual(['event', 'nonce']);
    setItem.mockRestore();
  });

  it('accepts known signals, ignores malformed values and unsubscribes', () => {
    const callback = vi.fn();
    const unsubscribe = subscribePlayerTabs(callback);
    const send = (key: string, newValue: string) => window.dispatchEvent(new StorageEvent('storage', { key, newValue }));
    send(PLAYER_EVENT_KEY, '{bad');
    send(PLAYER_EVENT_KEY, '{"event":"unknown"}');
    send('other', '{"event":"changed"}');
    send(PLAYER_EVENT_KEY, '{"event":"changed"}');
    send(PLAYER_EVENT_KEY, '{"event":"signed-out"}');
    expect(callback.mock.calls).toEqual([['changed'], ['signed-out']]);
    unsubscribe();
    send(PLAYER_EVENT_KEY, '{"event":"changed"}');
    expect(callback).toHaveBeenCalledTimes(2);
  });
});

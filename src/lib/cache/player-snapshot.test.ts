import { afterEach, describe, expect, it, vi } from 'vitest';
import { clearPlayerSnapshot, isCurrentPlayerSnapshot, PLAYER_SNAPSHOT_TTL, readPlayerSnapshot, writePlayerSnapshot } from './player-snapshot';

const now = 1_000_000;
const snapshot = { schemaVersion: 1, userId: 'player-a', savedAt: now - 100, data: { profile: { id: 'player-a' } } };

afterEach(() => vi.unstubAllGlobals());

describe('player snapshot validation', () => {
  it('accepts only recent snapshots belonging to the current player', () => {
    expect(isCurrentPlayerSnapshot(snapshot, 'player-a', now)).toBe(true);
    expect(isCurrentPlayerSnapshot(snapshot, 'player-b', now)).toBe(false);
    expect(isCurrentPlayerSnapshot({ ...snapshot, data: { profile: { id: 'player-b' } } }, 'player-a', now)).toBe(false);
  });

  it('rejects expired, future, malformed and old-schema records', () => {
    for (const value of [
      null, {}, { ...snapshot, schemaVersion: undefined },
      { ...snapshot, savedAt: now - PLAYER_SNAPSHOT_TTL },
      { ...snapshot, savedAt: now + 1 }, { ...snapshot, savedAt: NaN },
      { ...snapshot, data: null },
    ]) expect(isCurrentPlayerSnapshot(value, 'player-a', now)).toBe(false);
  });

  it('continues without browser storage', async () => {
    vi.stubGlobal('indexedDB', undefined);
    await expect(readPlayerSnapshot('player-a')).resolves.toBeUndefined();
    await expect(writePlayerSnapshot('player-a', snapshot.data)).resolves.toBeUndefined();
    await expect(clearPlayerSnapshot('player-a')).resolves.toBeUndefined();
  });

  it('closes a connection that succeeds after a blocked open', async () => {
    const close = vi.fn();
    const request = { onblocked: null as (() => void) | null, onsuccess: null as (() => void) | null, result: { close, onversionchange: null } };
    vi.stubGlobal('indexedDB', { open: () => {
      queueMicrotask(() => { request.onblocked?.(); request.onsuccess?.(); });
      return request;
    } });
    await expect(readPlayerSnapshot('player-a')).resolves.toBeUndefined();
    expect(close).toHaveBeenCalledOnce();
  });

  it('does not open storage for another player’s data', async () => {
    const open = vi.fn();
    vi.stubGlobal('indexedDB', { open });
    await writePlayerSnapshot('player-b', snapshot.data);
    expect(open).not.toHaveBeenCalled();
  });

  it('drops a pending write when the account is cleared before the connection opens', async () => {
    const requests: { onsuccess: (() => void) | null; result: unknown }[] = [];
    const put = vi.fn();
    const remove = vi.fn(() => ({ onsuccess: null }));
    const close = vi.fn();
    const db = {
      close, onversionchange: null,
      transaction: () => {
        const tx = {
          oncomplete: null as (() => void) | null,
          onerror: null, onabort: null,
          objectStore: () => ({ put, delete: remove }),
          abort: vi.fn(),
        };
        queueMicrotask(() => tx.oncomplete?.());
        return tx;
      },
    };
    vi.stubGlobal('indexedDB', { open: () => {
      const request = { onsuccess: null as (() => void) | null, result: db };
      requests.push(request);
      return request;
    } });
    const write = writePlayerSnapshot('player-a', snapshot.data);
    const clear = clearPlayerSnapshot('player-a');
    for (const request of requests) request.onsuccess?.();
    await Promise.all([write, clear]);
    expect(put).not.toHaveBeenCalled();
    expect(remove).toHaveBeenCalledWith('player-a');
    expect(close).toHaveBeenCalledTimes(2);
  });

  it('treats a quota error as a failed cache write', async () => {
    const close = vi.fn();
    const abort = vi.fn();
    const db = {
      close, onversionchange: null,
      transaction: () => ({
        abort,
        objectStore: () => ({
          openCursor: () => ({ onsuccess: null }),
          put: () => { throw new DOMException('Storage full', 'QuotaExceededError'); },
        }),
      }),
    };
    vi.stubGlobal('indexedDB', { open: () => {
      const request = { onsuccess: null as (() => void) | null, result: db };
      queueMicrotask(() => request.onsuccess?.());
      return request;
    } });
    await expect(writePlayerSnapshot('player-a', snapshot.data)).resolves.toBeUndefined();
    expect(abort).toHaveBeenCalledOnce();
    expect(close).toHaveBeenCalledOnce();
  });
});

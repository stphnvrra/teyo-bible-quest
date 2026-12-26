// Short-lived, account-scoped UI snapshots. Never store auth tokens or answer keys.
const DATABASE = 'teyo-ui-cache';
const STORE = 'player-snapshots';
export const PLAYER_SNAPSHOT_TTL = 5 * 60 * 1000;

type Snapshot = { userId: string; savedAt: number; data: Record<string, unknown> };

function openDatabase(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const request = indexedDB.open(DATABASE, 1);
      request.onupgradeneeded = () => {
        if (!request.result.objectStoreNames.contains(STORE)) {
          request.result.createObjectStore(STORE, { keyPath: 'userId' });
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
      request.onblocked = () => resolve(null);
    } catch { resolve(null); }
  });
}

async function transact<T>(mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest<T>): Promise<T | undefined> {
  const db = await openDatabase();
  if (!db) return undefined;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE, mode);
      const request = action(tx.objectStore(STORE));
      let result: T | undefined;
      request.onsuccess = () => { result = request.result; };
      tx.oncomplete = () => { db.close(); resolve(result); };
      tx.onerror = tx.onabort = () => { db.close(); resolve(undefined); };
    } catch { db.close(); resolve(undefined); }
  });
}

export async function readPlayerSnapshot(userId: string): Promise<Snapshot | undefined> {
  const snapshot = await transact('readonly', store => store.get(userId)) as Snapshot | undefined;
  if (!snapshot) return undefined;
  if (snapshot.userId !== userId || Date.now() - snapshot.savedAt >= PLAYER_SNAPSHOT_TTL || snapshot.savedAt > Date.now()) {
    await clearPlayerSnapshot(userId);
    return undefined;
  }
  return snapshot;
}

export async function writePlayerSnapshot(userId: string, data: Record<string, unknown>): Promise<void> {
  const profile = data.profile as Record<string, unknown> | undefined;
  if (!profile || profile.id !== userId) return;
  // Only the fields returned by the player summary are retained. Omit embedded photos.
  const avatar = typeof profile.avatarUrl === 'string' && /^(https:\/\/|\/[^/])/.test(profile.avatarUrl) ? profile.avatarUrl : null;
  const safe = {
    profile: { id: userId, username: profile.username, displayName: profile.displayName, avatarUrl: avatar, createdAt: profile.createdAt },
    stats: data.stats, levelProgress: data.levelProgress, recentActivity: data.recentActivity,
    achievements: data.achievements, dailyChallengeHistory: data.dailyChallengeHistory,
  };
  await transact('readwrite', store => store.put({ userId, savedAt: Date.now(), data: safe } satisfies Snapshot));
}

export async function clearPlayerSnapshot(userId: string): Promise<void> {
  await transact('readwrite', store => store.delete(userId));
}

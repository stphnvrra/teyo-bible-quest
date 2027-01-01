// Short-lived, account-scoped UI snapshots. The server remains authoritative.
const DATABASE = 'teyo-ui-cache';
const DATABASE_VERSION = 1;
const STORE = 'player-snapshots';
const SNAPSHOT_VERSION = 1;
const STORAGE_TIMEOUT = 3000;
export const PLAYER_SNAPSHOT_TTL = 5 * 60 * 1000;

type Snapshot = {
  schemaVersion: number;
  userId: string;
  savedAt: number;
  data: Record<string, unknown>;
};

// Prevent a write started before logout or invalidation from restoring cleared data.
const generations = new Map<string, number>();

function openDatabase(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    let settled = false;
    const finish = (db: IDBDatabase | null) => {
      if (settled) {
        db?.close();
        return;
      }
      settled = true;
      clearTimeout(timer);
      resolve(db);
    };
    const timer = setTimeout(() => finish(null), STORAGE_TIMEOUT);
    try {
      const request = indexedDB.open(DATABASE, DATABASE_VERSION);
      request.onupgradeneeded = () => {
        if (!request.result.objectStoreNames.contains(STORE)) {
          request.result.createObjectStore(STORE, { keyPath: 'userId' });
        }
      };
      request.onsuccess = () => {
        const db = request.result;
        db.onversionchange = () => db.close();
        finish(db);
      };
      request.onerror = () => finish(null);
      request.onblocked = () => finish(null);
    } catch { finish(null); }
  });
}

async function transact<T>(
  mode: IDBTransactionMode,
  action: (store: IDBObjectStore) => IDBRequest<T>,
  canStart: () => boolean = () => true,
): Promise<T | undefined> {
  const db = await openDatabase();
  if (!db) return undefined;
  if (!canStart()) {
    db.close();
    return undefined;
  }
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE, mode);
      let result: T | undefined;
      let settled = false;
      const finish = (value?: T) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        db.close();
        resolve(value);
      };
      const timer = setTimeout(() => {
        try { tx.abort(); } catch { /* already completed */ }
        finish();
      }, STORAGE_TIMEOUT);
      tx.oncomplete = () => finish(result);
      tx.onerror = tx.onabort = () => finish();
      try {
        const request = action(tx.objectStore(STORE));
        request.onsuccess = () => { result = request.result; };
      } catch {
        try { tx.abort(); } catch { /* already completed */ }
        finish();
      }
    } catch { db.close(); resolve(undefined); }
  });
}

export function isCurrentPlayerSnapshot(value: unknown, userId: string, now = Date.now()): value is Snapshot {
  if (!value || typeof value !== 'object') return false;
  const snapshot = value as Partial<Snapshot>;
  if (snapshot.schemaVersion !== SNAPSHOT_VERSION || snapshot.userId !== userId ||
      typeof snapshot.savedAt !== 'number' || !Number.isFinite(snapshot.savedAt) ||
      snapshot.savedAt > now || now - snapshot.savedAt >= PLAYER_SNAPSHOT_TTL ||
      !snapshot.data || typeof snapshot.data !== 'object') return false;
  const profile = snapshot.data.profile as Record<string, unknown> | undefined;
  return !!profile && profile.id === userId;
}

export async function readPlayerSnapshot(userId: string): Promise<Snapshot | undefined> {
  const snapshot = await transact('readwrite', store => {
    const request = store.get(userId);
    request.addEventListener('success', () => {
      if (request.result && !isCurrentPlayerSnapshot(request.result, userId)) store.delete(userId);
    });
    return request;
  }) as unknown;
  return isCurrentPlayerSnapshot(snapshot, userId) ? snapshot : undefined;
}

export async function writePlayerSnapshot(userId: string, data: Record<string, unknown>): Promise<void> {
  const profile = data.profile as Record<string, unknown> | undefined;
  if (!profile || profile.id !== userId) return;
  const generation = generations.get(userId) ?? 0;
  // Only player-summary fields are retained. Omit embedded photos.
  const avatar = typeof profile.avatarUrl === 'string' && /^(https:\/\/|\/[^/])/.test(profile.avatarUrl) ? profile.avatarUrl : null;
  const safe = {
    profile: { id: userId, username: profile.username, displayName: profile.displayName, avatarUrl: avatar, createdAt: profile.createdAt },
    stats: data.stats, levelProgress: data.levelProgress, recentActivity: data.recentActivity,
    achievements: data.achievements, dailyChallengeHistory: data.dailyChallengeHistory,
  };
  await transact('readwrite', store => {
    const cursor = store.openCursor();
    cursor.onsuccess = () => {
      const entry = cursor.result;
      if (!entry) return;
      const record = entry.value as Partial<Snapshot>;
      if (!record.userId || !isCurrentPlayerSnapshot(record, record.userId)) entry.delete();
      entry.continue();
    };
    return store.put({ schemaVersion: SNAPSHOT_VERSION, userId, savedAt: Date.now(), data: safe } satisfies Snapshot);
  }, () => generation === (generations.get(userId) ?? 0));
}

export async function clearPlayerSnapshot(userId: string): Promise<void> {
  generations.set(userId, (generations.get(userId) ?? 0) + 1);
  await transact('readwrite', store => store.delete(userId));
}

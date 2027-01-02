type HealthDependencies = {
  url?: string;
  key?: string;
  fetcher?: typeof fetch;
  now?: () => number;
};

/** Bounded, coalesced checks for public uptime monitoring. No account rows are returned. */
export function createHealthCheck({ url, key, fetcher = fetch, now = Date.now }: HealthDependencies) {
  let cached: { until: number; healthy: boolean } | undefined;
  let pending: Promise<boolean> | undefined;
  return async function check(): Promise<boolean> {
    if (!url || !key) return false;
    if (cached && now() < cached.until) return cached.healthy;
    if (pending) return pending;
    pending = (async () => {
      try {
        const headers = { apikey: key, Authorization: 'Bearer ' + key };
        const results = await Promise.all([
          fetcher(new URL('/auth/v1/health', url), { headers, cache: 'no-store', signal: AbortSignal.timeout(3000) }),
          fetcher(new URL('/rest/v1/profiles?select=id&limit=0', url), { method: 'HEAD', headers, cache: 'no-store', signal: AbortSignal.timeout(3000) }),
        ]);
        return results.every(result => result.ok);
      } catch { return false; }
    })();
    try {
      const healthy = await pending;
      cached = { healthy, until: now() + 15_000 };
      return healthy;
    } finally { pending = undefined; }
  };
}

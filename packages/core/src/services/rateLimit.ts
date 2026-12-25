export type RateLimiterOptions = {
  windowMs: number;
  max: number;
  now?: () => number;
};

// Small in-memory sliding-window limiter. Per-process only (fine for the local-first
// deployment); the Phase 8 edge layer replaces it with a shared store.
export type RateLimiter = {
  take: (key: string) => boolean;
  blocked: (key: string) => boolean;
  reset: (key: string) => void;
};

export const createRateLimiter = ({ windowMs, max, now = Date.now }: RateLimiterOptions): RateLimiter => {
  const hits = new Map<string, number[]>();
  const recentFor = (key: string, stamp: number): number[] =>
    (hits.get(key) ?? []).filter((at) => stamp - at < windowMs);

  return {
    blocked: (key) => recentFor(key, now()).length >= max,

    reset: (key) => {
      hits.delete(key);
    },

    take: (key) => {
      const stamp = now();
      const recent = recentFor(key, stamp);
      if (recent.length >= max) {
        hits.set(key, recent);
        return false;
      }
      recent.push(stamp);
      hits.set(key, recent);
      if (hits.size > 5_000) {
        for (const [entryKey, entryHits] of hits) {
          if (entryHits.length === 0 || stamp - (entryHits[entryHits.length - 1] ?? 0) >= windowMs) hits.delete(entryKey);
        }
      }
      return true;
    },
  };
};

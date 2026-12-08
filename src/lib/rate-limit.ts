type Bucket = { count: number; reset: number };
const g = globalThis as typeof globalThis & { __anneRl?: Map<string, Bucket> };
const buckets = (g.__anneRl ??= new Map());

/** Simple fixed-window limiter (per process). Returns true when the request is allowed. */
export function rateLimit(key: string, limit: number, windowMs: number) {
  const now = Date.now();
  const b = buckets.get(key);
  if (!b || b.reset < now) {
    buckets.set(key, { count: 1, reset: now + windowMs });
    if (buckets.size > 10_000) for (const [k, v] of buckets) if (v.reset < now) buckets.delete(k);
    return true;
  }
  b.count++;
  return b.count <= limit;
}

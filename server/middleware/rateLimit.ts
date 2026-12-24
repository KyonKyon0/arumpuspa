import type { Context, Next } from "hono"

interface RateBucket {
  count: number
  resetAt: number
}

/**
 * Fixed-window in-memory rate limiter keyed by client IP and route prefix.
 * O(1) Map lookup with lazy expiry eviction when map grows past 2,000 keys.
 */
export function createRateLimit(options: {
  windowMs: number
  maxRequests: number
  keyPrefix: string
}) {
  const buckets = new Map<string, RateBucket>()

  return async (c: Context, next: Next): Promise<Response | void> => {
    const now = Date.now()
    if (buckets.size > 2000) {
      for (const [k, v] of buckets) {
        if (v.resetAt <= now) buckets.delete(k)
      }
    }

    const ip =
      c.req.header("cf-connecting-ip") ??
      c.req.header("x-forwarded-for")?.split(",")[0]?.trim() ??
      "local"
    const key = `${options.keyPrefix}:${ip}`
    const current = buckets.get(key)

    if (!current || current.resetAt <= now) {
      buckets.set(key, { count: 1, resetAt: now + options.windowMs })
      await next()
      return
    }

    if (current.count >= options.maxRequests) {
      return c.json(
        {
          ok: false,
          error: {
            code: "RATE_LIMITED",
            message: "Terlalu banyak permintaan dalam waktu singkat. Coba sebentar lagi.",
          },
        },
        429
      )
    }

    current.count += 1
    await next()
  }
}

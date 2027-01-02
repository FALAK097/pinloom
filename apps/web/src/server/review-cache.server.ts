import { dbAll } from './db.server'

// Edge cache for the public review payload (`GET /api/v1/review`).
// Uses the Workers Cache API (per-colo, free) rather than KV so stale entries
// expire quickly everywhere and cache hits never touch D1. If the Cache API is
// unavailable (plain Node tests, workers.dev) every call is a safe no-op and
// reads fall through to D1.
const REVIEW_CACHE_TTL_SECONDS = 20
const REVIEW_CACHE_ORIGIN = 'https://pinloom-cache.internal'

function reviewCacheKey(token: string): Request {
  return new Request(`${REVIEW_CACHE_ORIGIN}/__cache/review?token=${encodeURIComponent(token)}`)
}

function reviewCache(): Cache | null {
  try {
    if (typeof caches === 'undefined') return null
    // Workers exposes the default colo cache as `caches.default`; the DOM lib
    // typing of CacheStorage does not declare it.
    const defaultCache = (caches as unknown as { default?: Cache }).default
    return defaultCache ?? null
  } catch {
    return null
  }
}

export async function readCachedReviewPayload(token: string): Promise<string | null> {
  if (!token) return null
  const cache = reviewCache()
  if (!cache) return null
  try {
    const hit = await cache.match(reviewCacheKey(token))
    if (!hit) return null
    return await hit.text()
  } catch {
    return null
  }
}

export async function writeCachedReviewPayload(token: string, body: string): Promise<void> {
  if (!token) return
  const cache = reviewCache()
  if (!cache) return
  try {
    await cache.put(
      reviewCacheKey(token),
      new Response(body, {
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': `public, max-age=${REVIEW_CACHE_TTL_SECONDS}`,
        },
      }),
    )
  } catch {
    // Cache writes are best-effort; never fail the request over them.
  }
}

export async function invalidateReviewCacheByToken(token: string | null | undefined): Promise<void> {
  if (!token) return
  const cache = reviewCache()
  if (!cache) return
  try {
    await cache.delete(reviewCacheKey(token))
  } catch {
    // Best-effort; the short TTL bounds staleness if the delete fails.
  }
}

export async function invalidateReviewCacheForProject(projectId: string | null | undefined): Promise<void> {
  if (!projectId) return
  const cache = reviewCache()
  if (!cache) return
  try {
    const rows = await dbAll<{ token: string }>('SELECT token FROM review_links WHERE project_id = ?', projectId)
    await Promise.all(
      rows.map((row) =>
        cache.delete(reviewCacheKey(row.token)).catch(() => {
          // Ignore individual delete failures.
        }),
      ),
    )
  } catch {
    // Best-effort; the short TTL bounds staleness if the lookup/delete fails.
  }
}

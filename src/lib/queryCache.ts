import { useCallback, useEffect, useState } from 'react'

// In-memory cache for read queries. Without it every return to a page (e.g. Back from a
// book detail) re-ran all of its Supabase queries; on slow connections, competing with
// cover downloads, the catalog then stayed empty for many seconds.
// Writes in libraryService call invalidateCache(), so edits show up immediately.

const FRESH_FOR_MS = 60_000

interface CacheEntry {
  value: unknown
  storedAt: number
}

const entries = new Map<string, CacheEntry>()
const inFlight = new Map<string, Promise<unknown>>()
let generation = 0

/** Last stored value for `key`, even if stale, so a page can paint before revalidating. */
export function peekCache<T>(key: string): T | undefined {
  return entries.get(key)?.value as T | undefined
}

/**
 * Returns the cached value while it is fresh; otherwise runs `fetcher` once (concurrent
 * callers share the same request) and caches the result. Errors are never cached.
 */
export function cachedQuery<T>(key: string, fetcher: () => Promise<T>): Promise<T> {
  const entry = entries.get(key)
  if (entry && Date.now() - entry.storedAt < FRESH_FOR_MS) {
    return Promise.resolve(entry.value as T)
  }

  const pending = inFlight.get(key)
  if (pending) return pending as Promise<T>

  const startedIn = generation
  const request = fetcher()
    .then((value) => {
      // A write happened while this was loading: the result may predate it, don't keep it.
      if (startedIn === generation) entries.set(key, { value, storedAt: Date.now() })
      return value
    })
    .finally(() => {
      if (inFlight.get(key) === request) inFlight.delete(key)
    })
  inFlight.set(key, request)
  return request
}

/** Forget everything; the next read of any key goes to the database. */
export function invalidateCache(): void {
  generation++
  entries.clear()
  inFlight.clear()
}

interface QueryState<T> {
  key: string
  data: T | undefined
  error: string | null
}

export interface CachedQueryResult<T> {
  data: T | undefined
  /** True while there is nothing to show yet. */
  loading: boolean
  /** Set when loading failed and there is no data to show. */
  error: string | null
  retry: () => void
}

/**
 * Loads `key` through the cache. Previously loaded data (even stale) is available on the
 * very first render, so a page restored with Back is complete immediately; stale data is
 * refreshed in the background. `key` must identify everything `fetcher` depends on.
 */
export function useCachedQuery<T>(key: string, fetcher: () => Promise<T>): CachedQueryResult<T> {
  const [state, setState] = useState<QueryState<T>>(() => ({
    key,
    data: peekCache<T>(key),
    error: null,
  }))
  const [attempt, setAttempt] = useState(0)

  // A new key (e.g. another filter or page) starts from whatever is cached for it.
  let current = state
  if (state.key !== key) {
    current = { key, data: peekCache<T>(key), error: null }
    setState(current)
  }

  useEffect(() => {
    let active = true
    cachedQuery(key, fetcher)
      .then((data) => {
        if (!active) return
        setState((prev) =>
          prev.key === key && prev.data === data && prev.error === null
            ? prev
            : { key, data, error: null }
        )
      })
      .catch((err: unknown) => {
        if (!active) return
        const message = err instanceof Error ? err.message : 'Gagal memuat data.'
        setState((prev) => (prev.key === key ? { ...prev, error: message } : prev))
      })
    return () => {
      active = false
    }
    // `key` describes the request completely, so `fetcher` is intentionally not a dependency.
  }, [key, attempt])

  const retry = useCallback(() => {
    setState((prev) => ({ ...prev, error: null }))
    setAttempt((n) => n + 1)
  }, [])

  return {
    data: current.data,
    loading: current.data === undefined && current.error === null,
    error: current.data === undefined ? current.error : null,
    retry,
  }
}

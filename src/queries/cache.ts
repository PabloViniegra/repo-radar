const SLOTS = ['dashboard', 'secondary-issues', 'workflow-runs', 'repo-insights'] as const

export type CacheSlot = (typeof SLOTS)[number]

export interface CachedEntry<T> {
  data: T
  updatedAt: number
}

function storageKey(slot: CacheSlot): string {
  return `repo-radar:cache:v1:${slot}`
}

function getStorage(): Storage | null {
  try {
    return globalThis.localStorage ?? null
  } catch {
    return null
  }
}

function isCachedEntry<T>(value: unknown): value is CachedEntry<T> {
  if (typeof value !== 'object' || value === null) return false

  if (!('data' in value) || value.data == null) return false

  if (!('updatedAt' in value) || typeof value.updatedAt !== 'number' || !Number.isFinite(value.updatedAt)) return false

  return true
}

export function readCache<T>(slot: CacheSlot): CachedEntry<T> | undefined {
  const storage = getStorage()

  if (!storage) return undefined

  try {
    const raw = storage.getItem(storageKey(slot))

    if (!raw) return undefined

    const parsed: unknown = JSON.parse(raw)

    return isCachedEntry<T>(parsed) ? { data: parsed.data, updatedAt: parsed.updatedAt } : undefined
  } catch {
    return undefined
  }
}

export function writeCache<T>(slot: CacheSlot, data: T, updatedAt = Date.now()): void {
  const storage = getStorage()

  if (!storage) return

  try {
    storage.setItem(storageKey(slot), JSON.stringify({ data, updatedAt }))
  } catch {
    /* storage full or unavailable: keep data in memory */
  }
}

export function clearCache(): void {
  const storage = getStorage()

  if (!storage) return

  try {
    for (const slot of SLOTS) storage.removeItem(storageKey(slot))
  } catch {
    /* ignore storage errors on sign-out */
  }
}

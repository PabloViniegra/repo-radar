export type CacheSlot = 'dashboard' | 'secondary-issues' | 'workflow-runs'

export interface CachedEntry<T> {
  data: T
  updatedAt: number
}

const SLOTS: readonly CacheSlot[] = ['dashboard', 'secondary-issues', 'workflow-runs']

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

export function readCache<T>(slot: CacheSlot): CachedEntry<T> | undefined {
  const storage = getStorage()

  if (!storage) return undefined

  try {
    const raw = storage.getItem(storageKey(slot))

    if (!raw) return undefined

    // SAFETY: versioned slot keys are written only by writeCache using the CachedEntry<T> shape; malformed JSON falls back in the catch.
    const parsed = JSON.parse(raw) as Partial<CachedEntry<T>> | null

    if (!parsed || !('data' in parsed) || parsed.data == null || parsed.updatedAt === undefined || !Number.isFinite(parsed.updatedAt)) return undefined

    return { data: parsed.data, updatedAt: parsed.updatedAt }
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

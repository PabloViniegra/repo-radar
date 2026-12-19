export function readStoredJson<T>(key: string, isValid: (value: unknown) => value is T): T | undefined {
  try {
    const raw = localStorage.getItem(key)

    if (!raw) return undefined

    const value: unknown = JSON.parse(raw)

    return isValid(value) ? value : undefined
  } catch {
    return undefined
  }
}

export function writeStoredJson<T>(key: string, value: T): void {
  try {
    if (value === undefined) localStorage.removeItem(key)
    else localStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* storage unavailable: state stays in memory */
  }
}

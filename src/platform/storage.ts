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

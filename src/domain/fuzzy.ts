/** Subsequence fuzzy score; higher is better, -1 means no match. `query` must be lowercase. */
export function fuzzyScore(text: string, query: string): number {
  if (!query) return 0
  const t = text.toLowerCase()
  const direct = t.indexOf(query)

  if (direct !== -1) return 1000 - direct
  let cursor = 0
  let gaps = 0

  for (const ch of query) {
    const found = t.indexOf(ch, cursor)

    if (found === -1) return -1
    gaps += found - cursor
    cursor = found + 1
  }

  return 500 - gaps
}

const HINT_PENALTY = 100
const SECONDARY_PENALTY = 100

export interface Rankable {
  label: string
  hint?: string
  secondary?: boolean
}

export function rankByQuery<T extends Rankable>(items: T[], query: string, limit: number): T[] {
  return items
    .flatMap((item) => {
      const score = Math.max(fuzzyScore(item.label, query), fuzzyScore(item.hint ?? '', query) - HINT_PENALTY)

      return score >= 0 ? [{ item, score: item.secondary ? score - SECONDARY_PENALTY : score }] : []
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((x) => x.item)
}

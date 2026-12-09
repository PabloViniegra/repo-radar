const WORD_START_BONUS = 200
const SUBSEQUENCE_WORD_BONUS = 15
const CONTIGUOUS_BONUS = 10

function isWordStart(text: string, index: number): boolean {
  return index === 0 || !/[\p{L}\p{N}]/u.test(text[index - 1])
}

/** Subsequence fuzzy score; higher is better, -1 means no match. `query` must be lowercase. */
export function fuzzyScore(text: string, query: string): number {
  if (!query) return 0
  const t = text.toLowerCase()
  const direct = t.indexOf(query)

  if (direct !== -1) return 1000 - direct + (isWordStart(t, direct) ? WORD_START_BONUS : 0)
  let cursor = 0
  let score = 500

  for (const ch of query) {
    const found = t.indexOf(ch, cursor)

    if (found === -1) return -1
    score -= found - cursor

    if (isWordStart(t, found)) score += SUBSEQUENCE_WORD_BONUS
    else if (found === cursor && cursor > 0) score += CONTIGUOUS_BONUS
    cursor = found + 1
  }

  return score
}

// Larger than WORD_START_BONUS so a word-start hit in a hint or secondary item never outranks the same hit in a primary label.
const HINT_PENALTY = WORD_START_BONUS + 100
const SECONDARY_PENALTY = WORD_START_BONUS + 100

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

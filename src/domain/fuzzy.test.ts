import { describe, expect, it } from 'vitest'
import { fuzzyScore, rankByQuery } from './fuzzy'

describe('fuzzyScore', () => {
  it('ranks a direct substring above a scattered subsequence', () => {
    expect(fuzzyScore('repo-radar', 'radar')).toBeGreaterThan(fuzzyScore('read a radio', 'radar'))
  })

  it('ranks a substring at a word start above one inside a word', () => {
    expect(fuzzyScore('owner/radar', 'rad')).toBeGreaterThan(fuzzyScore('abracadabra', 'rad'))
  })

  it('rewards initials and contiguous runs in a subsequence', () => {
    expect(fuzzyScore('pull requests', 'pr')).toBeGreaterThan(fuzzyScore('impeller', 'pr'))
    expect(fuzzyScore('go to issues', 'gti')).toBeGreaterThan(fuzzyScore('getting', 'gti'))
  })

  it('ranks a scattered subsequence below a late direct substring', () => {
    expect(fuzzyScore('a b c d e f g h', 'abcdefgh')).toBeLessThan(fuzzyScore('zzzzzzzzzzabcdefgh', 'abcdefgh'))
  })

  it('returns -1 when the query is not a subsequence', () => {
    expect(fuzzyScore('issues', 'pr')).toBe(-1)
  })
})

describe('rankByQuery', () => {
  const items = [
    { label: 'Go to Issues', hint: 'G I' },
    { label: 'owner/radar', hint: 'CI failing' },
    { label: 'Fix flaky test', hint: 'owner/radar#12' },
  ]

  it('prefers label matches over hint matches and drops non-matches', () => {
    expect(rankByQuery(items, 'radar', 10).map((i) => i.label)).toEqual(['owner/radar', 'Fix flaky test'])
  })

  it('ranks secondary items below primary matches of similar strength', () => {
    const ranked = rankByQuery(
      [
        { label: 'r · Pull requests', secondary: true },
        { label: 'Update the pull request template' },
      ],
      'pull',
      10,
    )

    expect(ranked.map((i) => i.label)).toEqual(['Update the pull request template', 'r · Pull requests'])
  })

  it('keeps a mid-word label match above a word-start hint match', () => {
    const ranked = rankByQuery([{ label: 'o/actions · deploy' }, { label: 'Interact' }, { label: 'x', hint: 'o/actions' }], 'act', 10)

    expect(ranked.map((i) => i.label)).toEqual(['o/actions · deploy', 'Interact', 'x'])
  })

  it('respects the limit', () => {
    expect(rankByQuery(items, 'o', 1)).toHaveLength(1)
  })
})

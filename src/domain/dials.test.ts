import { describe, expect, it } from 'vitest'
import { buildDials } from './dials'

const empty = { personalPrCount: 0, assignedIssues: [] }

describe('buildDials', () => {
  it('only counts what the attention list leaves out', () => {
    expect(buildDials(empty).map((d) => d.id)).toEqual(['prs', 'issues'])
  })

  it('uses the personal PR count and opens the combined personal tab', () => {
    expect(buildDials({ ...empty, personalPrCount: 2 })[0]).toMatchObject({ value: 2, to: '/pulls?tab=yours', label: '2 PRs tuyos o asignados' })
  })

  it('shows unknown totals when their searches are incomplete', () => {
    const [prs, issues] = buildDials({ ...empty, personalPrsIncomplete: true, issuesIncomplete: true })

    expect(prs).toMatchObject({ value: null, label: 'Tus PRs: cobertura parcial' })
    expect(issues).toMatchObject({ value: null, label: 'Issues asignados: cobertura parcial' })
  })
})

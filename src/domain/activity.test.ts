import { describe, expect, it } from 'vitest'
import { activitySearches, activitySummary, activitySince, ciBreakages, ciRecoveries } from './activity'
import type { WorkflowInsight } from './ciInsights'
import type { WorkflowRun } from './types'

const run = (id: number, conclusion: string, createdAt: string, overrides: Partial<WorkflowRun> = {}): WorkflowRun => ({
  id, name: 'CI', title: '', runNumber: id, repo: 'o/r', url: `u${id}`, status: 'completed', conclusion, branch: 'main', sha: `s${id}`,
  attempt: 1, event: 'push', createdAt, updatedAt: createdAt, startedAt: createdAt, isDefaultBranch: true, hasOpenPr: false, ...overrides,
})

describe('activitySince', () => {
  it('starts today at local midnight and the week six local days earlier', () => {
    const now = new Date(2026, 11, 6, 15, 30)

    expect(activitySince('day', now)).toBe(new Date(2026, 11, 6).toISOString())
    expect(activitySince('week', now)).toBe(new Date(2026, 10, 30).toISOString())
  })
})

describe('activitySearches', () => {
  it('builds GitHub searches bounded by the start of the period', () => {
    const q = activitySearches('2026-12-01T00:00:00.000Z')

    expect(q.merged).toBe('is:pr author:@me merged:>=2026-12-01T00:00:00+00:00')
    expect(q.opened).toBe('is:pr author:@me created:>=2026-12-01T00:00:00+00:00')
    expect(q.closedIssues).toBe('is:issue is:closed involves:@me closed:>=2026-12-01T00:00:00+00:00')
  })
})

describe('ciRecoveries', () => {
  it('lists default-branch workflows whose first success after a failure falls in the period', () => {
    const runs = [
      run(1, 'failure', '2026-11-30T10:00:00Z'),
      run(2, 'cancelled', '2026-12-01T09:00:00Z'),
      run(3, 'success', '2026-12-01T10:00:00Z'),
      run(4, 'success', '2026-12-01T11:00:00Z'),
      run(5, 'failure', '2026-11-29T10:00:00Z', { name: 'Old' }),
      run(6, 'success', '2026-11-30T10:00:00Z', { name: 'Old' }),
      run(7, 'failure', '2026-12-01T10:00:00Z', { name: 'Branch', isDefaultBranch: false }),
      run(8, 'success', '2026-12-01T11:00:00Z', { name: 'Branch', isDefaultBranch: false }),
    ]

    expect(ciRecoveries(runs, '2026-12-01T00:00:00Z')).toEqual([{ key: 'o/r|CI', repo: 'o/r', name: 'CI', url: 'u3', fixedAt: '2026-12-01T10:00:00Z' }])
  })
})

describe('ciBreakages', () => {
  it('keeps red streaks that began inside the period', () => {
    const insight = (key: string, since: string | null): WorkflowInsight => ({
      key, repo: 'o/r', name: key, url: '', flaky: false, duration: null, streak: since ? { runs: 1, since, atLeast: false } : null,
    })

    const result = ciBreakages([insight('new', '2026-12-02T00:00:00Z'), insight('old', '2026-11-20T00:00:00Z'), insight('green', null)], '2026-12-01T00:00:00Z')

    expect(result.map((i) => i.key)).toEqual(['new'])
  })
})

describe('activitySummary', () => {
  it('lists only the non-zero activity counts', () => {
    expect(activitySummary({ merged: 3, opened: 1, closedIssues: 0 }, 1, 0)).toBe('3 PRs fusionados · 1 PR abierto · 1 workflow recuperado')
    expect(activitySummary({ merged: 0, opened: 0, closedIssues: 0 }, 0, 0)).toBe('Sin actividad registrada')
  })
})

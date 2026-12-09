import { describe, expect, it } from 'vitest'
import { buildDials } from './dials'
import type { PullRequest, Repo } from './types'

const failing = (name: string): Repo => ({
  id: name, name, owner: 'o', nameWithOwner: `o/${name}`, url: '', description: null, isPrivate: false, isArchived: false,
  isFork: false, pushedAt: null, stargazerCount: 0, language: null, defaultBranch: 'main', defaultBranchSha: null, ci: 'FAILURE', openPrs: 0, openIssues: 0,
})

const pr: PullRequest = {
  id: 'p1', number: 7, title: 'Fix', url: 'u', isDraft: false, state: 'OPEN', createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z', repo: 'o/api', author: null, labels: [], reviewDecision: null, ci: null, comments: 0, autoMerge: false, mergeState: 'UNKNOWN',
}

const empty = { repoCount: 4, failingRepos: [], reviewRequested: [], personalPrCount: 0, assignedIssues: [] }

describe('buildDials', () => {
  it('fills the CI arc as the share of failing repos and names the first one', () => {
    const [ci] = buildDials({ ...empty, failingRepos: [failing('billing'), failing('web')] })

    expect(ci).toMatchObject({ value: 2, fill: 0.5, caption: 'billing en main y 1 más', label: '2 repos con CI fallando: billing y 1 más', lead: true })
  })

  it('leads with reviews when CI is green, and with nothing when both are clear', () => {
    expect(buildDials({ ...empty, reviewRequested: [pr] }).find((d) => d.lead)?.id).toBe('reviews')
    expect(buildDials({ ...empty, personalPrCount: 3 }).some((d) => d.lead)).toBe(false)
  })

  it('uses the personal PR count and opens the combined personal tab', () => {
    const dial = buildDials({ ...empty, reviewRequested: [pr], personalPrCount: 2 }).find((d) => d.id === 'prs')

    expect(dial).toMatchObject({ value: 2, to: '/pulls?tab=yours' })
  })

  it('shows an unknown review count when the search is incomplete', () => {
    const dial = buildDials({ ...empty, reviewsIncomplete: true }).find((d) => d.id === 'reviews')

    expect(dial).toMatchObject({ value: null, fill: null, label: 'Revisiones pendientes: consulta incompleta' })
  })

  it('gives only CI an arc, since the other totals have no scope to fill against', () => {
    expect(buildDials({ ...empty, reviewRequested: [pr], personalPrCount: 2 }).map((d) => d.fill)).toEqual([0, null, null, null])
  })

  it('names the first pending review in its label', () => {
    expect(buildDials({ ...empty, reviewRequested: [pr] }).find((d) => d.id === 'reviews')?.label).toBe('1 revisión pendiente: o/api #7')
  })
})

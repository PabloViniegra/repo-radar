import { describe, expect, it } from 'vitest'
import { changeNotifications, diffSync } from './changes'
import type { PullRequest, Repo } from './types'

const repo = (id: string, ci: Repo['ci'], extra: Partial<Repo> = {}): Repo => ({
  id,
  name: id,
  owner: 'o',
  nameWithOwner: `o/${id}`,
  url: '',
  description: null,
  isPrivate: false,
  isArchived: false,
  isFork: false,
  pushedAt: null,
  stargazerCount: 0,
  language: null,
  defaultBranch: 'main',
  ci,
  openPrs: 0,
  openIssues: 0,
  ...extra,
})

const pr = (id: string, number = 1): PullRequest => ({
  id,
  number,
  title: `PR ${id}`,
  url: '',
  isDraft: false,
  state: 'OPEN',
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
  repo: 'o/r',
  author: null,
  labels: [],
  reviewDecision: null,
  ci: null,
  comments: 0,
})

describe('diffSync', () => {
  it('flags repos that started failing and review requests that are new', () => {
    const changes = diffSync(
      { repos: [repo('a', 'SUCCESS'), repo('b', 'FAILURE')], reviewRequested: [pr('p1')] },
      { repos: [repo('a', 'FAILURE'), repo('b', 'FAILURE'), repo('c', 'FAILURE')], reviewRequested: [pr('p1'), pr('p2')] },
    )

    expect(changes.newlyFailing.map((r) => r.id)).toEqual(['a'])
    expect(changes.newReviews.map((p) => p.id)).toEqual(['p2'])
    expect([...changes.changedIds].sort()).toEqual(['a', 'p2'])
  })

  it('marks a repo as changed when its counters move', () => {
    const changes = diffSync(
      { repos: [repo('a', 'SUCCESS')], reviewRequested: [] },
      { repos: [repo('a', 'SUCCESS', { openPrs: 2 })], reviewRequested: [] },
    )

    expect([...changes.changedIds]).toEqual(['a'])
    expect(changes.newlyFailing).toEqual([])
  })
})

describe('changeNotifications', () => {
  it('names a single new review request', () => {
    const notes = changeNotifications({ changedIds: new Set(), newlyFailing: [], newReviews: [pr('p1', 7)] })

    expect(notes).toEqual([{ title: 'Review requested', body: 'o/r #7 · PR p1' }])
  })

  it('summarises several review requests and caps failing repos at three', () => {
    const failing = ['a', 'b', 'c', 'd'].map((id) => repo(id, 'FAILURE'))
    const notes = changeNotifications({ changedIds: new Set(), newlyFailing: failing, newReviews: [pr('p1'), pr('p2')] })

    expect(notes.map((n) => n.body)).toEqual([
      'o/a · main',
      'o/b · main',
      'o/c · main',
      '2 new pull requests are waiting for your review',
    ])
  })

  it('is empty when nothing changed', () => {
    expect(changeNotifications({ changedIds: new Set(), newlyFailing: [], newReviews: [] })).toEqual([])
  })
})

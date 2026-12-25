import { describe, expect, it } from 'vitest'
import { changeNotifications, collectVisitChanges, diffSync, observeReviews, summarizeVisitEvents, unlistedVisitEvents, visibleVisitEvents, type VisitEvent } from './changes'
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
  defaultBranchSha: null,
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
  autoMerge: false,
  mergeState: 'UNKNOWN',
})

describe('diffSync', () => {
  it('flags repos that started failing and review requests that are new', () => {
    const changes = diffSync(
      [repo('a', 'SUCCESS'), repo('b', 'FAILURE')],
      [repo('a', 'FAILURE'), repo('b', 'FAILURE'), repo('c', 'FAILURE')],
      observeReviews(['p1'], { reviewRequested: [pr('p1'), pr('p2')] }).added,
    )

    expect(changes.newlyFailing.map((r) => r.id)).toEqual(['a'])
    expect(changes.newReviews.map((p) => p.id)).toEqual(['p2'])
    expect([...changes.changedIds].sort()).toEqual(['a', 'p2'])
  })

  it('marks a repo as changed when its counters move', () => {
    const changes = diffSync(
      [repo('a', 'SUCCESS')],
      [repo('a', 'SUCCESS', { openPrs: 2 })],
      [],
    )

    expect([...changes.changedIds]).toEqual(['a'])
    expect(changes.newlyFailing).toEqual([])
  })
})

describe('changeNotifications', () => {
  it('names a single new review request', () => {
    const notes = changeNotifications({ changedIds: new Set(), newlyFailing: [], newReviews: [pr('p1', 7)] })

    expect(notes).toEqual([{ title: 'Revisión pendiente', body: 'o/r #7 · PR p1' }])
  })

  it('summarises several review requests and caps failing repos at three', () => {
    const failing = ['a', 'b', 'c', 'd'].map((id) => repo(id, 'FAILURE'))
    const notes = changeNotifications({ changedIds: new Set(), newlyFailing: failing, newReviews: [pr('p1'), pr('p2')] })

    expect(notes.map((n) => n.body)).toEqual([
      'o/a · main',
      'o/b · main',
      'o/c · main',
      '2 pull requests nuevos esperan tu revisión',
    ])
  })

  it('is empty when nothing changed', () => {
    expect(changeNotifications({ changedIds: new Set(), newlyFailing: [], newReviews: [] })).toEqual([])
  })
})

describe('collectVisitChanges', () => {
  it('starts with a baseline and keeps observed changes until they are marked as seen', () => {
    const snapshot = { repos: [repo('api', 'SUCCESS')], reviewRequested: [pr('existing')] }
    const initial = collectVisitChanges(null, snapshot, '2026-01-01T10:00:00Z')
    expect(initial.events).toEqual([])

    const failed = { repos: [repo('api', 'FAILURE')], reviewRequested: [pr('existing'), pr('new')] }
    const next = collectVisitChanges(initial, failed, '2026-01-01T10:05:00Z')
    expect(next.events.map((event) => event.kind)).toEqual(['ci-failed', 'review'])
    expect(collectVisitChanges(next, failed, '2026-01-01T10:06:00Z').events).toEqual(next.events)

    const pending = collectVisitChanges(next, { ...failed, repos: [repo('api', 'PENDING')] }, '2026-01-01T10:10:00Z')
    const recovered = collectVisitChanges({ ...pending, events: [] }, snapshot, '2026-01-01T10:15:00Z')
    expect(recovered.events.map((event) => event.kind)).toEqual(['ci-recovered'])
  })

  it('does not infer a recovery from a different default branch or missing CI status', () => {
    const failed = { repos: [repo('api', 'FAILURE')], reviewRequested: [] }
    const initial = collectVisitChanges(null, failed, '2026-01-01T10:00:00Z')
    const unknown = collectVisitChanges(initial, { ...failed, repos: [repo('api', null)] }, '2026-01-01T10:05:00Z')
    const renamed = { ...failed, repos: [repo('api', 'SUCCESS', { defaultBranch: 'trunk' })] }

    expect(unknown.events).toEqual([])
    expect(collectVisitChanges(unknown, renamed, '2026-01-01T10:10:00Z').events).toEqual([])
  })

  it('keeps the previous review baseline when the search is unavailable', () => {
    const snapshot = { repos: [], reviewRequested: [pr('existing')] }
    const initial = collectVisitChanges(null, snapshot, '2026-01-01T10:00:00Z')
    const partial = collectVisitChanges(initial, { ...snapshot, reviewRequested: null }, '2026-01-01T10:05:00Z')
    const restored = collectVisitChanges(partial, { ...snapshot, reviewRequested: [pr('existing'), pr('new')] }, '2026-01-01T10:10:00Z')

    expect(restored.events.map((event) => event.id)).toEqual(['review:new:2026-01-01T10:10:00Z'])

    const noBaseline = collectVisitChanges(null, { ...snapshot, reviewRequested: null }, '2026-01-01T10:00:00Z')
    expect(collectVisitChanges(noBaseline, snapshot, '2026-01-01T10:05:00Z').events).toEqual([])

    const cleared = collectVisitChanges(restored, { ...snapshot, reviewRequested: [] }, '2026-01-01T10:15:00Z')
    expect(collectVisitChanges(cleared, snapshot, '2026-01-01T10:20:00Z').events[0]?.id).toBe('review:existing:2026-01-01T10:20:00Z')
  })

  it('records new reviews on capped pages without treating a returning PR as new', () => {
    const coverage = { reviewRequested: 'limited' } as const
    const initial = collectVisitChanges(null, { repos: [], reviewRequested: [pr('old')], coverage }, '2026-01-01T10:00:00Z')
    const later = { repos: [], reviewRequested: [pr('new')], coverage }
    const next = collectVisitChanges(initial, later, '2026-01-01T10:05:00Z')
    const returning = { ...later, reviewRequested: [pr('old'), pr('new')] }
    const reviewChanges = observeReviews(initial.reviewIds, later)

    expect(next.events.map((event) => event.id)).toEqual(['review:new:2026-01-01T10:05:00Z'])
    expect(collectVisitChanges(next, returning, '2026-01-01T10:10:00Z').events).toEqual(next.events)
    expect([...diffSync([], [], reviewChanges.added).changedIds]).toEqual(['new'])
    expect(changeNotifications(diffSync([], [], reviewChanges.added))).toHaveLength(1)
    expect(observeReviews(reviewChanges.ids, returning).added).toEqual([])
  })

  it('retains CI changes even when bot reviews fill the visible history quota', () => {
    const initial = collectVisitChanges(null, { repos: [repo('api', 'SUCCESS')], reviewRequested: [] }, '2026-01-01T10:00:00Z')
    const failed = { repos: [repo('api', 'FAILURE')], reviewRequested: [] }
    const next = collectVisitChanges(initial, failed, '2026-01-01T10:05:00Z')

    const bots = Array.from({ length: 31 }, (_, index) => ({
      ...pr(`bot-${index}`),
      author: { login: 'dependabot[bot]', avatarUrl: '' },
    }))

    const latest = collectVisitChanges(next, { ...failed, reviewRequested: bots }, '2026-01-01T10:10:00Z')

    expect(visibleVisitEvents(latest.events, false).map((event) => event.kind)).toEqual(['ci-failed'])
    expect(visibleVisitEvents(latest.events, true)).toHaveLength(30)
  })
})

describe('unlistedVisitEvents', () => {
  const events: VisitEvent[] = [
    { id: 'a', repo: 'o/web', at: '2026-01-01T00:00:00Z', kind: 'ci-failed', branch: 'main' },
    { id: 'b', repo: 'o/web', at: '2026-01-01T00:00:00Z', kind: 'ci-failed', branch: 'feat/cart' },
    { id: 'c', repo: 'o/web', at: '2026-01-01T00:00:00Z', kind: 'review', number: 4, title: 'Fix', bot: false },
    { id: 'd', repo: 'o/api', at: '2026-01-01T00:00:00Z', kind: 'ci-recovered', branch: 'main' },
  ]

  it('drops events the attention list already shows', () => {
    const kept = unlistedVisitEvents(events, { failingRepos: [{ nameWithOwner: 'o/web', defaultBranch: 'main' }], reviewRequested: [{ repo: 'o/web', number: 4 }] })

    expect(kept.map((e) => e.id)).toEqual(['b', 'd'])
  })
})

describe('summarizeVisitEvents', () => {
  it('counts each kind and leaves out the absent ones', () => {
    const recovered = (id: string): VisitEvent => ({ id, repo: 'o/r', at: '2026-01-01T00:00:00Z', kind: 'ci-recovered', branch: 'main' })
    const review: VisitEvent = { id: 'rv', repo: 'o/r', at: '2026-01-01T00:00:00Z', kind: 'review', number: 1, title: 'Fix', bot: false }

    expect(summarizeVisitEvents([recovered('a'), review, recovered('b')])).toBe('2 recuperaciones de CI · 1 revisión nueva')
    expect(summarizeVisitEvents([recovered('a')])).toBe('1 recuperación de CI')
  })
})

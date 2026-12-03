import { describe, expect, it } from 'vitest'
import { canEnableAutoMerge, filterBotPrs, isBotLogin, isBotPr, isReadyToShip, partitionBotPrs, withAutoMerge } from './prs'
import type { PullRequest } from './types'

function makePr(overrides: Partial<PullRequest> = {}): PullRequest {
  return {
    id: 'pr-1',
    number: 1,
    title: 'Update deps',
    url: 'https://github.com/o/r/pull/1',
    isDraft: false,
    state: 'OPEN',
    createdAt: '2026-12-01T10:00:00Z',
    updatedAt: '2026-12-01T11:00:00Z',
    repo: 'o/r',
    author: { login: 'pablo', avatarUrl: '' },
    labels: [],
    reviewDecision: null,
    ci: null,
    comments: 0,
    autoMerge: false,
    mergeState: 'UNKNOWN',
    ...overrides,
  }
}

describe('bot detection', () => {
  it('matches [bot] suffixes and known GraphQL bot logins case-insensitively', () => {
    expect(isBotLogin('dependabot[bot]')).toBe(true)
    expect(isBotLogin('Renovate[bot]')).toBe(true)
    expect(isBotLogin('dependabot')).toBe(true)
    expect(isBotLogin('renovate')).toBe(true)
    expect(isBotLogin('github-actions')).toBe(true)
    expect(isBotLogin('pablo')).toBe(false)
    expect(isBotLogin(null)).toBe(false)
  })

  it('partitions and filters bot PRs without mutating input', () => {
    const human = makePr({ id: 'h1', author: { login: 'alice', avatarUrl: '' } })
    const bot = makePr({ id: 'b1', author: { login: 'dependabot[bot]', avatarUrl: '' } })

    expect(isBotPr(human)).toBe(false)
    expect(isBotPr(bot)).toBe(true)
    expect(partitionBotPrs([human, bot])).toEqual({ human: [human], bots: [bot] })
    expect(filterBotPrs([human, bot], false)).toEqual([human])
    expect(filterBotPrs([human, bot], true)).toEqual([human, bot])
  })
})

describe('isReadyToShip', () => {
  it('is true for clean, open, non-draft approved PRs with passing or absent CI', () => {
    expect(isReadyToShip(makePr({ reviewDecision: 'APPROVED', ci: 'SUCCESS', mergeState: 'CLEAN' }))).toBe(true)
    expect(isReadyToShip(makePr({ reviewDecision: 'APPROVED', ci: null, mergeState: 'CLEAN' }))).toBe(true)
  })

  it('is false for drafts, unapproved PRs, or failing/pending CI', () => {
    expect(isReadyToShip(makePr({ isDraft: true, reviewDecision: 'APPROVED', ci: 'SUCCESS', mergeState: 'CLEAN' }))).toBe(false)
    expect(isReadyToShip(makePr({ reviewDecision: 'REVIEW_REQUIRED', ci: 'SUCCESS', mergeState: 'CLEAN' }))).toBe(false)
    expect(isReadyToShip(makePr({ reviewDecision: 'APPROVED', ci: 'FAILURE', mergeState: 'CLEAN' }))).toBe(false)
    expect(isReadyToShip(makePr({ reviewDecision: 'APPROVED', ci: 'PENDING', mergeState: 'CLEAN' }))).toBe(false)
    expect(isReadyToShip(makePr({ state: 'MERGED', reviewDecision: 'APPROVED', ci: 'SUCCESS', mergeState: 'CLEAN' }))).toBe(false)
  })

  it.each(['BLOCKED', 'DIRTY', 'BEHIND', 'UNKNOWN'] as const)('does not present an approved PR with merge state %s as ready', (mergeState) => {
    expect(isReadyToShip(makePr({ reviewDecision: 'APPROVED', ci: 'SUCCESS', mergeState }))).toBe(false)
  })
})

describe('canEnableAutoMerge', () => {
  const bot = { author: { login: 'dependabot[bot]', avatarUrl: '' }, mergeState: 'BLOCKED' } as const

  it('offers auto-merge on open bot PRs that GitHub still blocks on required checks or reviews', () => {
    expect(canEnableAutoMerge(makePr({ ...bot, ci: 'PENDING' }))).toBe(true)
    expect(canEnableAutoMerge(makePr({ ...bot, mergeState: 'BEHIND' }))).toBe(true)
  })

  it('hides it when the PR is already mergeable, since GitHub rejects auto-merge on a clean PR', () => {
    expect(canEnableAutoMerge(makePr({ ...bot, ci: 'SUCCESS', mergeState: 'CLEAN' }))).toBe(false)
    expect(canEnableAutoMerge(makePr({ ...bot, mergeState: 'UNSTABLE' }))).toBe(false)
    expect(canEnableAutoMerge(makePr({ ...bot, mergeState: 'UNKNOWN' }))).toBe(false)
  })

  it('keeps human PRs out, since merging them from a list skips reading the diff', () => {
    expect(canEnableAutoMerge(makePr({ mergeState: 'BLOCKED' }))).toBe(false)
  })

  it('skips drafts, failing checks and PRs that already have auto-merge', () => {
    expect(canEnableAutoMerge(makePr({ ...bot, isDraft: true }))).toBe(false)
    expect(canEnableAutoMerge(makePr({ ...bot, ci: 'FAILURE' }))).toBe(false)
    expect(canEnableAutoMerge(makePr({ ...bot, autoMerge: true }))).toBe(false)
    expect(canEnableAutoMerge(makePr({ ...bot, state: 'MERGED' }))).toBe(false)
  })
})

describe('withAutoMerge', () => {
  it('marks the PR in every list without touching other PRs', () => {
    const target = makePr({ id: 'a' })
    const other = makePr({ id: 'b' })
    const next = withAutoMerge({ reviewRequested: null, myPrs: [target, other], assignedPrs: [target] }, 'a')

    expect(next.myPrs.map((p) => p.autoMerge)).toEqual([true, false])
    expect(next.assignedPrs[0].autoMerge).toBe(true)
    expect(next.reviewRequested).toBeNull()
  })
})

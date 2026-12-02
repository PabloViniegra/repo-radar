import { describe, expect, it } from 'vitest'
import { filterBotPrs, isBotLogin, isBotPr, isReadyToShip, partitionBotPrs } from './prs'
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
  it('is true for open non-draft approved PRs with passing or absent CI', () => {
    expect(isReadyToShip(makePr({ reviewDecision: 'APPROVED', ci: 'SUCCESS' }))).toBe(true)
    expect(isReadyToShip(makePr({ reviewDecision: 'APPROVED', ci: null }))).toBe(true)
  })

  it('is false for drafts, unapproved PRs, or failing/pending CI', () => {
    expect(isReadyToShip(makePr({ isDraft: true, reviewDecision: 'APPROVED', ci: 'SUCCESS' }))).toBe(false)
    expect(isReadyToShip(makePr({ reviewDecision: 'REVIEW_REQUIRED', ci: 'SUCCESS' }))).toBe(false)
    expect(isReadyToShip(makePr({ reviewDecision: 'APPROVED', ci: 'FAILURE' }))).toBe(false)
    expect(isReadyToShip(makePr({ reviewDecision: 'APPROVED', ci: 'PENDING' }))).toBe(false)
    expect(isReadyToShip(makePr({ state: 'MERGED', reviewDecision: 'APPROVED', ci: 'SUCCESS' }))).toBe(false)
  })
})

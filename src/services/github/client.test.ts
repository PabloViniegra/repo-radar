import { afterEach, describe, expect, it, vi } from 'vitest'
import { GitHubError, isErrorBody, rest, toSyncError } from './client'

describe('GitHub client helpers', () => {
  it('narrows REST error bodies with non-empty message strings', () => {
    expect(isErrorBody({ message: 'Bad credentials' })).toBe(true)
    expect(isErrorBody({ message: '' })).toBe(false)
    expect(isErrorBody({ message: 401 })).toBe(false)
    expect(isErrorBody(['Bad credentials'])).toBe(false)
    expect(isErrorBody(null)).toBe(false)
  })

  it('maps GitHubError into discriminated SyncError values', () => {
    expect(toSyncError(new GitHubError('rate-limit', 'Limit', '2026-01-01T00:00:00Z'))).toEqual({
      kind: 'rate-limit',
      message: 'Limit',
      resetAt: '2026-01-01T00:00:00Z',
    })
    expect(toSyncError(new GitHubError('auth', 'Expired'))).toEqual({
      kind: 'auth',
      message: 'Expired',
    })
    expect(toSyncError(new Error('Network down'))).toEqual({
      kind: 'other',
      message: 'Network down',
    })
  })
})

describe('rate limits', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.useRealTimers()
  })

  function respond(status: number, headers: Record<string, string>, message = 'Forbidden'): void {
    vi.useFakeTimers({ now: new Date('2026-01-01T00:00:00Z') })
    vi.stubGlobal('fetch', () => Promise.resolve(Response.json({ message }, { status, headers })))
  }

  it.each([
    ['a secondary limit with quota left', 403, { 'retry-after': '90', 'x-ratelimit-remaining': '4000' }, '2026-01-01T00:01:30.000Z'],
    ['a 429 without headers', 429, {}, '2026-01-01T00:01:00.000Z'],
    ['an exhausted primary quota', 403, { 'x-ratelimit-remaining': '0', 'x-ratelimit-reset': '1767226200' }, '2026-01-01T00:10:00.000Z'],
  ])('recognises %s', async (_name, status, headers, resetAt) => {
    respond(status, headers)

    await expect(rest('fixture', '/user')).rejects.toMatchObject({ kind: 'rate-limit', resetAt })
  })

  it('recognises a secondary limit that only the message reveals', async () => {
    respond(403, { 'x-ratelimit-remaining': '4000' }, 'You have exceeded a secondary rate limit.')

    await expect(rest('fixture', '/user')).rejects.toMatchObject({ kind: 'rate-limit', resetAt: '2026-01-01T00:01:00.000Z' })
  })

  it('does not mistake a permission error for a rate limit', async () => {
    respond(403, { 'x-ratelimit-remaining': '4000' })

    await expect(rest('fixture', '/user')).rejects.not.toMatchObject({ kind: 'rate-limit' })
  })
})

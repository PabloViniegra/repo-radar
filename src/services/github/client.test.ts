import { describe, expect, it } from 'vitest'
import { GitHubError, isErrorBody, toSyncError } from './client'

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

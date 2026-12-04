// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest'
import { clearCache, readCache, writeCache } from './cache'

beforeEach(() => {
  localStorage.clear()
})

describe('query SWR cache', () => {
  it('persists and restores a timestamped payload by slot', () => {
    const payload = { viewer: { login: 'demo' }, repos: [] }

    writeCache('dashboard', payload, 1_700_000_000_000)

    expect(readCache<typeof payload>('dashboard')).toEqual({
      data: payload,
      updatedAt: 1_700_000_000_000,
    })
  })

  it('returns undefined when cached JSON is malformed or missing a valid timestamp', () => {
    localStorage.setItem('repo-radar:cache:v1:dashboard', '{broken')
    expect(readCache('dashboard')).toBeUndefined()

    localStorage.setItem('repo-radar:cache:v1:dashboard', JSON.stringify({ data: {}, updatedAt: 'nope' }))
    expect(readCache('dashboard')).toBeUndefined()

    localStorage.setItem('repo-radar:cache:v1:dashboard', JSON.stringify({ data: null, updatedAt: 123 }))
    expect(readCache('dashboard')).toBeUndefined()
  })

  it('clears all cached slots without touching unrelated settings', () => {
    localStorage.setItem('repo-radar:settings', '{"theme":"dark"}')
    writeCache('dashboard', { ok: 1 }, 100)
    writeCache('secondary-issues', { ok: 2 }, 200)
    writeCache('workflow-runs', { ok: 3 }, 300)

    clearCache()

    expect(readCache('dashboard')).toBeUndefined()
    expect(readCache('secondary-issues')).toBeUndefined()
    expect(readCache('workflow-runs')).toBeUndefined()
    expect(localStorage.getItem('repo-radar:settings')).toBe('{"theme":"dark"}')
  })
})

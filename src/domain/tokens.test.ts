import { describe, expect, it } from 'vitest'
import { isFineGrainedToken, missingScopes } from './tokens'

describe('missingScopes', () => {
  it('accepts a token with exactly the required scopes', () => {
    expect(missingScopes('repo, read:org')).toEqual([])
  })

  it('counts broader org scopes as read:org', () => {
    expect(missingScopes('admin:org, repo, gist')).toEqual([])
  })

  it('lists every required scope that is absent', () => {
    expect(missingScopes('repo')).toEqual(['read:org'])
    expect(missingScopes('')).toEqual(['repo', 'read:org'])
  })

  it('does not treat a scope prefix as the scope itself', () => {
    expect(missingScopes('public_repo, read:org')).toEqual(['repo'])
  })

  it('has nothing to compare when the header is absent', () => {
    expect(missingScopes(null)).toEqual([])
  })
})

describe('isFineGrainedToken', () => {
  it('recognises the fine-grained prefix', () => {
    expect(isFineGrainedToken('  github_pat_11ABC')).toBe(true)
    expect(isFineGrainedToken('ghp_abc')).toBe(false)
  })
})

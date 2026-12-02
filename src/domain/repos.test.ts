import { describe, expect, it } from 'vitest'
import { filterRepos, nextScope } from './repos'
import type { Repo } from './types'

const repo = (nameWithOwner: string, overrides: Partial<Repo> = {}): Repo => ({
  id: nameWithOwner,
  name: nameWithOwner.split('/')[1],
  owner: nameWithOwner.split('/')[0],
  nameWithOwner,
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
  ci: 'SUCCESS',
  openPrs: 0,
  openIssues: 0,
  ...overrides,
})

const repos = [
  repo('me/radar', { ci: 'FAILURE', description: 'Dashboard' }),
  repo('me/notes'),
  repo('org/api', { ci: 'ERROR' }),
]

const names = (list: Repo[]) => list.map((r) => r.nameWithOwner)

describe('filterRepos', () => {
  it('keeps only failing CI in the failing scope', () => {
    expect(names(filterRepos(repos, { scope: 'failing', text: '', owner: 'me', pinned: [] }))).toEqual(['me/radar', 'org/api'])
  })

  it('keeps only pinned repos in the pinned scope', () => {
    expect(names(filterRepos(repos, { scope: 'pinned', text: '', owner: 'me', pinned: ['org/api'] }))).toEqual(['org/api'])
  })

  it('keeps only repos owned by the viewer in the mine scope', () => {
    expect(names(filterRepos(repos, { scope: 'mine', text: '', owner: 'me', pinned: [] }))).toEqual(['me/radar', 'me/notes'])
  })

  it('matches the text against the visible owner/name only, case-insensitively', () => {
    expect(names(filterRepos(repos, { scope: 'all', text: ' RADAR ', owner: 'me', pinned: [] }))).toEqual(['me/radar'])
    expect(filterRepos(repos, { scope: 'all', text: 'dashboard', owner: 'me', pinned: [] })).toEqual([])
    expect(names(filterRepos(repos, { scope: 'failing', text: 'api', owner: 'me', pinned: [] }))).toEqual(['org/api'])
  })
})

describe('nextScope', () => {
  it('cycles through every scope and wraps around', () => {
    expect([nextScope('all'), nextScope('pinned'), nextScope('mine'), nextScope('failing')]).toEqual(['pinned', 'mine', 'failing', 'all'])
  })
})

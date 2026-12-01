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
    expect(names(filterRepos(repos, { scope: 'failing', text: '', owner: 'me' }))).toEqual(['me/radar', 'org/api'])
  })

  it('keeps only repos owned by the viewer in the mine scope', () => {
    expect(names(filterRepos(repos, { scope: 'mine', text: '', owner: 'me' }))).toEqual(['me/radar', 'me/notes'])
  })

  it('matches the text against the visible owner/name only, case-insensitively', () => {
    expect(names(filterRepos(repos, { scope: 'all', text: ' RADAR ', owner: 'me' }))).toEqual(['me/radar'])
    expect(filterRepos(repos, { scope: 'all', text: 'dashboard', owner: 'me' })).toEqual([])
    expect(names(filterRepos(repos, { scope: 'failing', text: 'api', owner: 'me' }))).toEqual(['org/api'])
  })
})

describe('nextScope', () => {
  it('cycles through every scope and wraps around', () => {
    expect([nextScope('all'), nextScope('mine'), nextScope('failing')]).toEqual(['mine', 'failing', 'all'])
  })
})

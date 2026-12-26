import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ciMeta, isFailing, isRunFailed, issueMeta, prMeta, repoHealth, runMeta } from './state'
import type { Issue, PullRequest, Repo, WorkflowRun } from './types'

const NOW = new Date('2026-06-01T12:00:00Z')
const daysAgo = (days: number) => new Date(NOW.getTime() - days * 86_400_000).toISOString()

const repo = (overrides: Partial<Repo> = {}): Repo => ({
  id: 'o/r',
  name: 'r',
  owner: 'o',
  nameWithOwner: 'o/r',
  url: '',
  description: null,
  isPrivate: false,
  isArchived: false,
  isFork: false,
  pushedAt: daysAgo(1),
  stargazerCount: 0,
  language: null,
  defaultBranch: 'main',
  defaultBranchSha: null,
  ci: 'SUCCESS',
  openPrs: 0,
  openIssues: 0,
  ...overrides,
})

const run = (status: WorkflowRun['status'], conclusion: string | null): WorkflowRun => ({
  id: 1, name: 'CI', title: '', runNumber: 1, repo: 'o/r', url: '', status, conclusion, branch: 'main', sha: 'abc',
  attempt: 1, event: 'push', createdAt: '', updatedAt: '', startedAt: null, isDefaultBranch: true, hasOpenPr: false,
})

const pr = (overrides: Partial<PullRequest>): PullRequest => ({
  id: '1', number: 1, title: '', url: '', isDraft: false, state: 'OPEN', createdAt: '', updatedAt: '', repo: 'o/r',
  author: null, labels: [], reviewDecision: null, ci: null, comments: 0, autoMerge: false, mergeState: 'CLEAN',
  ...overrides,
})

const issue = (overrides: Partial<Issue>): Issue => ({
  id: '1', number: 1, title: '', url: '', state: 'OPEN', stateReason: null, createdAt: '', updatedAt: '', repo: 'o/r',
  author: null, labels: [], assignees: [], comments: 0,
  ...overrides,
})

describe('repoHealth', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(NOW)
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  const none = new Set<string>()
  const reviewed = new Set(['o/r'])

  it('puts failing CI above a pending review request', () => {
    expect(repoHealth(repo({ ci: 'FAILURE' }), reviewed)).toMatchObject({ state: 'alert', label: 'CI fallando' })
    expect(repoHealth(repo({ ci: 'ERROR' }), none).state).toBe('alert')
  })

  it('puts a pending review request above running CI', () => {
    expect(repoHealth(repo({ ci: 'PENDING' }), reviewed)).toMatchObject({ state: 'caution', label: 'Revisión pendiente', pulse: false })
  })

  it('pulses only while CI is running', () => {
    expect(repoHealth(repo({ ci: 'PENDING' }), none)).toMatchObject({ state: 'caution', pulse: true })
    expect(repoHealth(repo({ ci: 'EXPECTED' }), none).pulse).toBe(true)
    expect(repoHealth(repo(), none).pulse).toBe(false)
  })

  it('keeps a failing archived repo in alert', () => {
    expect(repoHealth(repo({ ci: 'FAILURE', isArchived: true }), none).state).toBe('alert')
  })

  it('marks repos idle when archived, never pushed or untouched for more than 90 days', () => {
    expect(repoHealth(repo({ isArchived: true }), none)).toMatchObject({ state: 'idle', label: 'Archivado' })
    expect(repoHealth(repo({ pushedAt: null }), none)).toMatchObject({ state: 'idle', label: 'Inactivo' })
    expect(repoHealth(repo({ pushedAt: daysAgo(91) }), none)).toMatchObject({ state: 'idle', label: 'Inactivo' })
  })

  it('captions only states a repo row shows nowhere else', () => {
    expect(repoHealth(repo({ pushedAt: null }), none).captioned).toBe(true)
    expect(repoHealth(repo({ ci: 'PENDING' }), reviewed).captioned).toBe(true)
    expect(repoHealth(repo({ isArchived: true }), none).captioned).toBe(false)
    expect(repoHealth(repo({ ci: 'FAILURE' }), none).captioned).toBe(false)
    expect(repoHealth(repo(), none).captioned).toBe(false)
  })

  it('treats a repo pushed exactly 90 days ago as still active', () => {
    expect(repoHealth(repo({ pushedAt: daysAgo(90) }), none).state).toBe('ok')
  })

  it('reports a healthy active repo as ok, with or without CI', () => {
    expect(repoHealth(repo(), none)).toMatchObject({ state: 'ok', label: 'Correcto' })
    expect(repoHealth(repo({ ci: null }), none).state).toBe('ok')
  })
})

describe('CI state', () => {
  it('counts only FAILURE and ERROR as failing', () => {
    expect(isFailing('FAILURE')).toBe(true)
    expect(isFailing('ERROR')).toBe(true)
    expect(isFailing('PENDING')).toBe(false)
    expect(isFailing('SUCCESS')).toBe(false)
    expect(isFailing(null)).toBe(false)
  })

  it('shows no badge when a repo has no CI', () => {
    expect(ciMeta(null)).toBeNull()
    expect(ciMeta('EXPECTED')?.state).toBe('caution')
  })
})

describe('workflow runs', () => {
  it('counts failure, timeout and startup failure of completed runs as failed', () => {
    expect(isRunFailed(run('completed', 'failure'))).toBe(true)
    expect(isRunFailed(run('completed', 'timed_out'))).toBe(true)
    expect(isRunFailed(run('completed', 'startup_failure'))).toBe(true)
  })

  it('does not count cancelled, action-required or unfinished runs as failed', () => {
    expect(isRunFailed(run('completed', 'cancelled'))).toBe(false)
    expect(isRunFailed(run('completed', 'action_required'))).toBe(false)
    expect(isRunFailed(run('in_progress', 'failure'))).toBe(false)
  })

  it('shows active runs as in progress regardless of a stale conclusion', () => {
    expect(runMeta(run('queued', null))).toMatchObject({ state: 'caution', label: 'En cola' })
    expect(runMeta(run('waiting', 'failure'))).toMatchObject({ state: 'caution', label: 'En curso' })
  })

  it('maps run outcomes to their urgency', () => {
    expect(runMeta(run('completed', 'success')).state).toBe('ok')
    expect(runMeta(run('completed', 'timed_out'))).toMatchObject({ state: 'alert', label: 'Tiempo agotado' })
    expect(runMeta(run('completed', 'action_required')).state).toBe('caution')
    expect(runMeta(run('completed', 'cancelled')).state).toBe('idle')
  })

  it('humanises unknown conclusions and labels missing ones as skipped', () => {
    expect(runMeta(run('completed', 'neutral_result')).label).toBe('Neutral result')
    expect(runMeta(run('completed', null)).label).toBe('Omitido')
  })
})

describe('pull requests and issues', () => {
  it('lets merged and closed states win over the draft flag', () => {
    expect(prMeta(pr({ state: 'MERGED', isDraft: true })).label).toBe('Fusionado')
    expect(prMeta(pr({ state: 'CLOSED', isDraft: true })).label).toBe('Cerrado')
    expect(prMeta(pr({ isDraft: true }))).toMatchObject({ state: 'idle', label: 'Borrador' })
    expect(prMeta(pr({})).state).toBe('ok')
  })

  it('distinguishes issues closed as not planned from completed ones', () => {
    expect(issueMeta(issue({})).state).toBe('ok')
    expect(issueMeta(issue({ state: 'CLOSED', stateReason: 'NOT_PLANNED' }))).toMatchObject({ state: 'idle', label: 'No planeado' })
    expect(issueMeta(issue({ state: 'CLOSED', stateReason: 'DUPLICATE' }))).toMatchObject({ state: 'idle', label: 'Duplicado' })
    expect(issueMeta(issue({ state: 'CLOSED', stateReason: 'COMPLETED' })).state).toBe('done')
    expect(issueMeta(issue({ state: 'CLOSED', stateReason: null })).state).toBe('done')
  })
})

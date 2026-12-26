import { describe, expect, it } from 'vitest'
import { applySnoozes, attentionCounterState, buildAttention, clearAttention, liveSnoozes, snoozeKey, type AttentionItem } from './attention'
import type { UiState } from './state'
import type { PullRequest, Repo, WorkflowRun } from './types'

const item = (id: string, state: UiState): AttentionItem => ({
  id, state, icon: 'dot', repo: 'o/r', title: '', detail: '', url: '', at: '2026-01-01T00:00:00Z', severity: 1,
})

describe('attentionCounterState', () => {
  it('is closed when any item is closed, even behind a pending one', () => {
    expect(attentionCounterState([item('a', 'caution'), item('b', 'alert')])).toBe('alert')
  })

  it('takes the first item state otherwise', () => {
    expect(attentionCounterState([item('a', 'caution'), item('b', 'idle')])).toBe('caution')
  })

  it('is undefined for an empty list', () => {
    expect(attentionCounterState([])).toBeUndefined()
  })
})

describe('clearAttention', () => {
  const verified = { syncFailed: false, incomplete: false, securityFailed: false, securityLoaded: true, snoozed: 0 }

  it('claims all clear only when every source was checked', () => {
    expect(clearAttention(verified)).toBe('clear')
    expect(clearAttention({ ...verified, snoozed: 2 })).toBe('snoozed')
  })

  it('does not claim all clear while security is pending or after it failed', () => {
    expect(clearAttention({ ...verified, securityLoaded: false, snoozed: 1 })).toBe('checking')
    expect(clearAttention({ ...verified, securityLoaded: false, securityFailed: true })).toBe('incomplete')
    expect(clearAttention({ ...verified, securityFailed: true })).toBe('incomplete')
  })

  it('reports a failed sync before anything else', () => {
    expect(clearAttention({ ...verified, syncFailed: true, incomplete: true })).toBe('stale')
  })
})

describe('buildAttention', () => {
  const failing: Repo = {
    id: 'r1', name: 'r', owner: 'o', nameWithOwner: 'o/r', url: 'https://github.com/o/r', description: null, isPrivate: false,
    isArchived: false, isFork: false, pushedAt: '2026-01-05T00:00:00Z', stargazerCount: 0, language: null, defaultBranch: 'main', defaultBranchSha: null,
    ci: 'FAILURE', openPrs: 0, openIssues: 0,
  }

  const idlePr: PullRequest = {
    id: 'p1', number: 7, title: 'Fix', url: 'u', isDraft: false, state: 'OPEN', createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z', repo: 'o/r', author: null, labels: [], reviewDecision: null, ci: null, comments: 0, autoMerge: false, mergeState: 'UNKNOWN',
  }

  it('ranks failing CI first and gives it no time, since the push time is not the failure time', () => {
    const [ci, stale] = buildAttention({ failingRepos: [failing], reviewRequested: [], myPrs: [idlePr], securityFindings: [] }, Date.parse('2026-01-10T00:00:00Z'))

    expect(ci).toMatchObject({ id: 'ci:r1', at: null })
    expect(stale.title).toBe('Sin actividad desde hace 9 días')
  })

  it('surfaces approved green PRs as ready to ship ahead of stale PRs', () => {
    const readyPr: PullRequest = {
      ...idlePr,
      id: 'p2',
      number: 9,
      title: 'Ship it',
      updatedAt: '2026-01-09T12:00:00Z',
      reviewDecision: 'APPROVED',
      ci: 'SUCCESS',
      mergeState: 'CLEAN',
    }

    const items = buildAttention({ failingRepos: [], reviewRequested: [], myPrs: [idlePr, readyPr], securityFindings: [] }, Date.parse('2026-01-10T00:00:00Z'))

    expect(items.map((i) => i.id)).toEqual(['ready:p2', 'stale:p1'])
    expect(items[0]).toMatchObject({ state: 'ok', icon: 'git-merge', title: 'Lista para fusionar' })
  })

  it('ranks urgent security findings right after failing CI and leaves minor ones to Health', () => {
    const items = buildAttention({
      failingRepos: [failing],
      reviewRequested: [],
      myPrs: [idlePr],
      securityFindings: [
        { nameWithOwner: 'o/minor', dependabotTotal: 2, topSeverity: 'LOW', secretAlerts: 0 },
        { nameWithOwner: 'o/leak', dependabotTotal: 0, topSeverity: null, secretAlerts: 1 },
        { nameWithOwner: 'o/deps', dependabotTotal: 1, topSeverity: 'CRITICAL', secretAlerts: 0 },
      ],
    }, Date.parse('2026-01-10T00:00:00Z'))

    expect(items.map((i) => i.id)).toEqual(['ci:r1', 'sec:o/leak', 'sec:o/deps', 'stale:p1'])
    expect(items[1]).toMatchObject({ title: 'Secreto expuesto', at: null, url: 'https://github.com/o/leak/security/secret-scanning' })
    expect(items[2].title).toBe('Alerta crítica de Dependabot')
  })

  it('keeps the security subject to what the title leaves out', () => {
    const [leak, deps] = buildAttention({
      failingRepos: [],
      reviewRequested: [],
      myPrs: [],
      securityFindings: [
        { nameWithOwner: 'o/leak', dependabotTotal: 4, topSeverity: 'MODERATE', secretAlerts: 1 },
        { nameWithOwner: 'o/deps', dependabotTotal: 4, topSeverity: 'CRITICAL', secretAlerts: 0 },
      ],
    })

    expect(leak).toMatchObject({ title: 'Secreto expuesto', detail: '4 alertas de Dependabot, la más grave media' })
    expect(deps).toMatchObject({ title: 'Alerta crítica de Dependabot', detail: '4 alertas abiertas en total' })
  })

  it('names the failing default-branch run as the CI subject', () => {
    const repo: Repo = { ...failing, defaultBranchSha: 'abc' }
    // SAFETY: the subject and defaultBranchFailure read only these fields.
    const run = { id: 1, name: 'CI', title: 'Update deps', runNumber: 101, repo: 'o/r', url: 'https://github.com/o/r/actions/runs/1', isDefaultBranch: true, sha: 'abc' } as WorkflowRun
    const [withRun] = buildAttention({ failingRepos: [repo], reviewRequested: [], myPrs: [], securityFindings: [], failingRuns: [run] })
    const [withoutRun] = buildAttention({ failingRepos: [repo], reviewRequested: [], myPrs: [], securityFindings: [] })

    expect(withRun).toMatchObject({ detail: 'CI #101 · Update deps', url: run.url })
    expect(withoutRun).toMatchObject({ detail: 'o/r', url: 'https://github.com/o/r/actions' })
  })
})

describe('snoozing', () => {
  const pr = (at: string): AttentionItem => ({ ...item('rr:p1', 'caution'), at })
  const ci = (headSha: string): AttentionItem => ({ ...item('ci:r1', 'alert'), at: null, headSha })
  const sec = (revision: string): AttentionItem => ({ ...item('sec:o/r', 'alert'), at: null, revision })

  it('resurfaces a snoozed security item when its alert counts change', () => {
    const keys = [snoozeKey(sec('1:0:'))]

    expect(applySnoozes([sec('1:0:')], keys).active).toHaveLength(0)
    expect(applySnoozes([sec('2:0:')], keys).active).toHaveLength(1)
  })

  it('hides a snoozed item until it changes', () => {
    const keys = [snoozeKey(pr('2026-01-01T00:00:00Z'))]

    expect(applySnoozes([pr('2026-01-01T00:00:00Z')], keys)).toEqual({ active: [], snoozed: 1 })
    expect(applySnoozes([pr('2026-01-02T00:00:00Z')], keys).active).toHaveLength(1)
  })

  it('brings failing CI back after a new push to the default branch', () => {
    const keys = [snoozeKey(ci('aaa'))]

    expect(applySnoozes([ci('aaa')], keys).snoozed).toBe(1)
    expect(applySnoozes([ci('bbb')], keys).active).toHaveLength(1)
  })

  it('forgets snoozes whose item is gone or changed, so a later recurrence is shown', () => {
    const keys = [snoozeKey(ci('aaa')), snoozeKey(pr('2026-01-01T00:00:00Z'))]

    expect(liveSnoozes([pr('2026-01-01T00:00:00Z')], keys)).toEqual([snoozeKey(pr('2026-01-01T00:00:00Z'))])
  })

  it('keeps a security snooze while GitHub cannot report the alerts of that repo', () => {
    const keys = [snoozeKey(sec('1:0:'))]

    expect(liveSnoozes([], keys, ['o/r'])).toEqual(keys)
    expect(liveSnoozes([], keys, ['o/r2'])).toEqual([])
  })
})

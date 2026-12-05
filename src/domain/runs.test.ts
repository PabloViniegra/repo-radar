import { describe, expect, it } from 'vitest'
import { failingRuns, historyEntries, historySummary, historyUntil, passedOnRetry, previousAttempt, RUN_HISTORY_LIMIT, rerunMode, runEventLabel, runHistories, runHistoryKey, type RunAttempt } from './runs'
import { runMeta } from './state'
import type { WorkflowRun } from './types'

const run = (status: WorkflowRun['status'], conclusion: string | null): WorkflowRun => ({
  id: 1, name: 'CI', title: '', runNumber: 1, repo: 'o/r', url: '', status, conclusion, branch: 'main', sha: 'abc',
  attempt: 1,
  event: 'push', createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-01-01T00:00:00Z', startedAt: null, isDefaultBranch: true, hasOpenPr: false,
})

it('confirms a successful retry only against a failed attempt of the same execution and commit', () => {
  const retried = { ...run('completed', 'success'), attempt: 3 }
  const attempt: RunAttempt = { id: 1, attempt: 2, sha: 'abc', status: 'completed', conclusion: 'failure' }

  expect(previousAttempt(retried)).toBe(2)
  expect(previousAttempt(run('completed', 'success'))).toBeNull()
  expect(previousAttempt({ ...run('in_progress', null), attempt: 2 })).toBeNull()
  expect(passedOnRetry(retried, attempt)).toBe(true)
  expect(passedOnRetry(retried, { ...attempt, id: 2 })).toBe(false)
  expect(passedOnRetry(retried, { ...attempt, sha: 'def' })).toBe(false)
  expect(passedOnRetry(retried, { ...attempt, conclusion: 'cancelled' })).toBe(false)
})

describe('rerunMode', () => {
  it('reruns only the failed jobs of a failed run', () => {
    expect(rerunMode(run('completed', 'failure'))).toBe('failed')
    expect(rerunMode(run('completed', 'timed_out'))).toBe('failed')
  })

  it('reruns the whole run when it finished without failing', () => {
    expect(rerunMode(run('completed', 'success'))).toBe('all')
    expect(rerunMode(run('completed', 'cancelled'))).toBe('all')
  })

  it('cannot rerun a run that is still going', () => {
    expect(rerunMode(run('in_progress', null))).toBeNull()
    expect(rerunMode(run('queued', null))).toBeNull()
  })
})

describe('failingRuns', () => {
  const at = (createdAt: string, patch: Partial<WorkflowRun>): WorkflowRun => ({ ...run('completed', 'success'), createdAt, updatedAt: createdAt, ...patch })

  it('drops a failed tag run once a newer run of the same workflow passes', () => {
    const runs = [
      at('2026-01-01T00:00:00Z', { id: 1, branch: 'v1.0.0', conclusion: 'failure', isDefaultBranch: false }),
      at('2026-01-02T00:00:00Z', { id: 2, branch: 'main' }),
      at('2026-01-02T00:00:01Z', { id: 3, branch: 'v1.1.0', isDefaultBranch: false }),
    ]

    expect(failingRuns(runs)).toEqual([])
  })

  it('ignores failures from pull requests that are no longer open', () => {
    const closed = at('2026-01-03T00:00:00Z', { branch: 'dependabot/x', event: 'pull_request', conclusion: 'failure', isDefaultBranch: false })

    expect(failingRuns([at('2026-01-01T00:00:00Z', {}), closed])).toEqual([])
  })

  it('keeps a default branch failure visible after a newer tag or PR-less branch run passes', () => {
    const broken = at('2026-01-01T00:00:00Z', { id: 1, conclusion: 'failure' })
    const tag = at('2026-01-02T00:00:00Z', { id: 2, branch: 'v2.0.0', isDefaultBranch: false })
    const wip = at('2026-01-03T00:00:00Z', { id: 3, branch: 'wip', isDefaultBranch: false })

    expect(failingRuns([broken, tag, wip])).toEqual([broken])
  })

  it('keeps a failed PR-less branch run until a newer default branch run supersedes it', () => {
    const wip = at('2026-01-02T00:00:00Z', { id: 2, branch: 'wip', conclusion: 'failure', isDefaultBranch: false })

    expect(failingRuns([at('2026-01-01T00:00:00Z', { id: 1 }), wip])).toEqual([wip])
    expect(failingRuns([wip, at('2026-01-03T00:00:00Z', { id: 3 })])).toEqual([])
  })

  it('supersedes tag failures even when the default branch is the head of an open pull request', () => {
    const tag = at('2026-01-01T00:00:00Z', { id: 1, branch: 'v1.0.0', conclusion: 'failure', isDefaultBranch: false })

    expect(failingRuns([tag, at('2026-01-02T00:00:00Z', { id: 2, hasOpenPr: true })])).toEqual([])
  })

  it('lets the newest push or pull request run decide an open pull request branch', () => {
    const pr = { branch: 'feat', isDefaultBranch: false, hasOpenPr: true }
    const failedPush = at('2026-01-01T00:00:00Z', { ...pr, id: 1, conclusion: 'failure' })
    const passedPr = at('2026-01-02T00:00:00Z', { ...pr, id: 2, event: 'pull_request' })

    expect(failingRuns([failedPush, passedPr])).toEqual([])
  })

  it('keeps an open pull request failing even when the default branch passes', () => {
    const pr = at('2026-01-01T00:00:00Z', { id: 2, branch: 'feat', event: 'pull_request', conclusion: 'failure', isDefaultBranch: false, hasOpenPr: true })

    expect(failingRuns([pr, at('2026-01-02T00:00:00Z', {})])).toEqual([pr])
  })
})

it('names run triggers in Spanish and falls back to the raw event without underscores', () => {
  expect(['workflow_dispatch', 'schedule', 'pull_request', 'check_suite'].map(runEventLabel)).toEqual(['manual', 'programado', 'PR', 'check suite'])
})

describe('run history', () => {
  const at = (id: number, minute: number, conclusion: string | null, extra: Partial<WorkflowRun> = {}): WorkflowRun => ({
    ...run('completed', conclusion),
    id,
    runNumber: id,
    createdAt: `2026-01-01T00:${String(minute).padStart(2, '0')}:00Z`,
    ...extra,
  })

  it('groups runs by repo, workflow and branch in chronological order', () => {
    const groups = runHistories([at(2, 2, 'failure'), at(1, 1, 'success'), at(3, 3, 'success', { branch: 'feat' })])

    expect(groups.get('o/r|CI|main')?.map((r) => r.id)).toEqual([1, 2])
    expect(groups.get(runHistoryKey(at(3, 3, null, { branch: 'feat' })))?.map((r) => r.id)).toEqual([3])
  })

  it('ends the history at the given run and keeps only the latest entries', () => {
    const history = Array.from({ length: 14 }, (_, i) => at(i + 1, i, 'success'))

    expect(historyUntil(history, history[2]).map((r) => r.id)).toEqual([1, 2, 3])
    expect(historyUntil(history, history[13])).toHaveLength(RUN_HISTORY_LIMIT)
    expect(historyUntil(history, at(99, 59, 'success'))).toEqual([])
  })

  it('summarises outcomes for assistive technology', () => {
    const history = [at(1, 1, 'success'), at(2, 2, 'failure'), at(3, 3, 'cancelled')]

    expect(historySummary(history)).toBe('3 ejecuciones recientes cargadas en main: 1 correcta, 1 fallida, 1 otra')
    expect(historyEntries(history).map((e) => e.state)).toEqual(['ok', 'alert', runMeta(history[2]).state])
  })
})

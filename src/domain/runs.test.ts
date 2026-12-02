import { describe, expect, it } from 'vitest'
import { passedOnRetry, previousAttempt, rerunMode, type RunAttempt } from './runs'
import type { WorkflowRun } from './types'

const run = (status: WorkflowRun['status'], conclusion: string | null): WorkflowRun => ({
  id: 1, name: 'CI', title: '', runNumber: 1, repo: 'o/r', url: '', status, conclusion, branch: 'main', sha: 'abc',
  attempt: 1,
  event: 'push', createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-01-01T00:00:00Z', startedAt: null, isDefaultBranch: true,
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

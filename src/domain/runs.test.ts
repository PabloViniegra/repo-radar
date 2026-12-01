import { describe, expect, it } from 'vitest'
import { rerunMode } from './runs'
import type { WorkflowRun } from './types'

const run = (status: WorkflowRun['status'], conclusion: string | null): WorkflowRun => ({
  id: 1, name: 'CI', title: '', runNumber: 1, repo: 'o/r', url: '', status, conclusion, branch: 'main', sha: 'abc',
  event: 'push', createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-01-01T00:00:00Z', startedAt: null, isDefaultBranch: true,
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

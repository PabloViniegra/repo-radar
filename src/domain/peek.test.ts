import { describe, expect, it } from 'vitest'
import {
  checkState,
  eveQuickPrompts,
  failureLocation,
  isJobFailing,
  isSamePeekTarget,
  jobState,
  mergeableMeta,
  prCheckoutCommand,
  resolveAttentionPeekTarget,
  safeExternalUrl,
  sortChecks,
  sortJobs,
  splitRepo,
  summarizeChecks,
  summarizePrForEve,
  summarizeRunForEve,
  truncateText,
} from './peek'
import type { PullRequest, PullRequestDetail, WorkflowRun, WorkflowRunDetail } from './types'

const pr: PullRequest = {
  id: 'pr-1',
  number: 42,
  title: 'Add quick peek',
  url: 'https://github.com/pablo/repo-radar/pull/42',
  isDraft: false,
  state: 'OPEN',
  createdAt: '2026-12-01T10:00:00Z',
  updatedAt: '2026-12-01T12:00:00Z',
  repo: 'pablo/repo-radar',
  author: null,
  labels: [],
  reviewDecision: 'REVIEW_REQUIRED',
  ci: 'FAILURE',
  comments: 2,
  autoMerge: false,
  mergeState: 'UNKNOWN',
}

const run: WorkflowRun = {
  id: 99,
  name: 'CI',
  title: 'fix: tests',
  runNumber: 12,
  attempt: 1,
  repo: 'pablo/repo-radar',
  url: 'https://github.com/pablo/repo-radar/actions/runs/99',
  status: 'completed',
  conclusion: 'failure',
  branch: 'main',
  sha: 'abcdef1234567',
  event: 'push',
  createdAt: '2026-12-01T10:00:00Z',
  updatedAt: '2026-12-01T10:05:00Z',
  startedAt: '2026-12-01T10:01:00Z',
  isDefaultBranch: true,
  hasOpenPr: false,
}

describe('peek helpers', () => {
  it('compares targets by kind and id', () => {
    expect(isSamePeekTarget({ kind: 'pr', pr }, { kind: 'pr', pr })).toBe(true)
    expect(isSamePeekTarget({ kind: 'pr', pr }, { kind: 'run', run })).toBe(false)
    expect(isSamePeekTarget({ kind: 'run', run }, { kind: 'run', run, focusFailure: true })).toBe(false)
    expect(isSamePeekTarget(null, { kind: 'run', run })).toBe(false)
  })

  it('splits owner/name and formats checkout command', () => {
    expect(splitRepo('pablo/repo-radar')).toEqual({ owner: 'pablo', name: 'repo-radar' })
    expect(splitRepo('invalid')).toBeNull()
    expect(prCheckoutCommand(pr)).toBe('gh pr checkout 42 -R pablo/repo-radar')
  })

  it('maps mergeable states to visual badges', () => {
    expect(mergeableMeta('MERGEABLE').state).toBe('ok')
    expect(mergeableMeta('CONFLICTING').state).toBe('alert')
    expect(mergeableMeta('UNKNOWN').state).toBe('idle')
  })

  it('validates external URLs to http/https only', () => {
    expect(safeExternalUrl('https://github.com/pablo/repo-radar')).toBe('https://github.com/pablo/repo-radar')
    expect(safeExternalUrl('http://localhost:3000/check')).toBe('http://localhost:3000/check')
    expect(safeExternalUrl('javascript:alert(1)')).toBeNull()
    expect(safeExternalUrl('file:///etc/passwd')).toBeNull()
    expect(safeExternalUrl('mailto:test@example.com')).toBeNull()
    expect(safeExternalUrl('tel:+123456')).toBeNull()
    expect(safeExternalUrl('not a url')).toBeNull()
    expect(safeExternalUrl(null)).toBeNull()
  })

  it('sorts and summarizes PR checks failing first without counting cancelled/stale as passed', () => {
    const checks = [
      { id: '1', name: 'lint', status: 'COMPLETED', conclusion: 'SUCCESS', url: null },
      { id: '2', name: 'build', status: 'IN_PROGRESS', conclusion: null, url: null },
      { id: '3', name: 'test', status: 'COMPLETED', conclusion: 'FAILURE', url: 'https://example.com' },
      { id: '4', name: 'boot', status: 'COMPLETED', conclusion: 'STARTUP_FAILURE', url: null },
      { id: '5', name: 'deploy', status: 'COMPLETED', conclusion: 'CANCELLED', url: null },
      { id: '6', name: 'old', status: 'COMPLETED', conclusion: 'STALE', url: null },
    ]

    expect(sortChecks(checks).map((c) => c.name)).toEqual(['boot', 'test', 'build', 'deploy', 'lint', 'old'])
    expect(summarizeChecks(checks)).toEqual({ failed: 2, pending: 1, passed: 1 })
    expect(checkState(checks[2]).state).toBe('alert')
    expect(checkState(checks[3]).state).toBe('alert')
    expect(checkState(checks[4]).state).toBe('idle')
    expect(checkState(checks[1]).state).toBe('caution')
    expect(checkState(checks[0]).state).toBe('ok')
  })

  it('sorts workflow jobs failing first and summarizes for Eve', () => {
    const detail: WorkflowRunDetail = {
      totalJobs: 1,
      jobs: [
        {
          id: 1,
          name: 'lint',
          url: 'https://github.com/pablo/repo-radar/actions/runs/99/job/1',
          status: 'completed',
          conclusion: 'success',
          startedAt: null,
          completedAt: null,
          steps: [],
        },
        {
          id: 2,
          name: 'unit-tests',
          url: 'https://github.com/pablo/repo-radar/actions/runs/99/job/2',
          status: 'completed',
          conclusion: 'failure',
          startedAt: null,
          completedAt: null,
          steps: [
            { name: 'Checkout', number: 1, status: 'completed', conclusion: 'success' },
            { name: 'Run vitest', number: 2, status: 'completed', conclusion: 'failure' },
          ],
        },
      ],
      annotations: [
        { jobName: 'unit-tests', path: 'src/domain/peek.ts', startLine: 10, level: 'failure', message: 'Expected true to be false' },
      ],
    }

    expect(sortJobs(detail.jobs).map((j) => j.name)).toEqual(['unit-tests', 'lint'])
    expect(isJobFailing(detail.jobs[0])).toBe(false)
    expect(isJobFailing(detail.jobs[1])).toBe(true)
    expect(failureLocation(detail.jobs)).toEqual({ jobId: 2, stepNumber: 2 })
    expect(failureLocation([{ ...detail.jobs[1], steps: [] }])).toEqual({ jobId: 2, stepNumber: null })
    expect(failureLocation([detail.jobs[0]])).toBeNull()
    expect(jobState(detail.jobs[1]).state).toBe('alert')
    expect(summarizeRunForEve(detail)).toEqual({
      failedJobs: [{ name: 'unit-tests', failedSteps: ['Run vitest'] }],
      annotations: [{ job: 'unit-tests', path: 'src/domain/peek.ts', line: 10, message: 'Expected true to be false' }],
    })
  })

  it('summarizes PR details for Eve and truncates long text', () => {
    const detail: PullRequestDetail = {
      body: 'Summary',
      mergeable: 'CONFLICTING',
      headRefName: 'feat/peek',
      baseRefName: 'main',
      additions: 120,
      deletions: 14,
      changedFiles: 4,
      totalChecks: 1,
      checks: [
        { id: 'c1', name: 'typecheck', status: 'COMPLETED', conclusion: 'FAILURE', url: null },
        { id: 'c2', name: 'lint', status: 'COMPLETED', conclusion: 'SUCCESS', url: null },
      ],
      files: [{ path: 'src/domain/peek.ts', additions: 100, deletions: 0 }],
      comments: [{ id: 'c1', author: 'alice', body: 'a'.repeat(300), createdAt: '2026-12-01T11:00:00Z' }],
    }

    const summary = summarizePrForEve(detail)
    expect(summary.mergeable).toBe('CONFLICTING')
    expect(summary.branch).toBe('feat/peek -> main')
    expect(summary.failedChecks).toEqual(['typecheck'])
    expect(summary.recentComments[0].snippet.length).toBeLessThanOrEqual(180)
    expect(truncateText('hello', 10)).toBe('hello')
  })

  it('provides quick Eve prompts for both PRs and workflow runs', () => {
    expect(eveQuickPrompts({ kind: 'pr', pr })).toHaveLength(2)
    expect(eveQuickPrompts({ kind: 'run', run })).toHaveLength(2)
  })

  it('resolves attention items to their matching PR or failing workflow run', () => {
    const ciItem = {
      id: 'ci:repo-1',
      state: 'alert' as const,
      icon: 'x-circle-fill' as const,
      repo: 'pablo/repo-radar',
      title: 'CI fallando en main',
      detail: 'pablo/repo-radar',
      url: 'https://github.com/pablo/repo-radar/actions',
      headSha: run.sha,
      at: null,
      severity: 0,
    }

    const prItem = { ...ciItem, id: 'rr:pr-1', title: 'Revisión pendiente' }

    const featureRun = { ...run, id: 98, branch: 'feature', isDefaultBranch: false }
    const olderRun = { ...run, id: 97, sha: 'old-commit' }

    expect(resolveAttentionPeekTarget(ciItem, { failingRuns: [featureRun, olderRun, run], prs: [pr] })).toEqual({ kind: 'run', run, focusFailure: true })
    expect(resolveAttentionPeekTarget(ciItem, { failingRuns: [featureRun, olderRun], prs: [pr] })).toBeNull()
    expect(resolveAttentionPeekTarget({ ...ciItem, headSha: null }, { failingRuns: [run], prs: [pr] })).toBeNull()
    expect(resolveAttentionPeekTarget(prItem, { failingRuns: [run], prs: [pr] })).toEqual({ kind: 'pr', pr })
    expect(resolveAttentionPeekTarget({ ...prItem, id: 'ready:pr-1' }, { failingRuns: [run], prs: [pr] })).toEqual({ kind: 'pr', pr })
    expect(resolveAttentionPeekTarget({ ...prItem, id: 'rr:missing' }, { failingRuns: [run], prs: [pr] })).toBeNull()
  })
})

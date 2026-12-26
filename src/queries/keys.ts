import type { WorkflowRun } from '@/domain/types'

const ALL = ['github'] as const

export const githubKeys = {
  all: ALL,
  dashboard: () => [...ALL, 'dashboard'] as const,
  secondaryIssues: () => [...ALL, 'secondary-issues'] as const,
  workflowRunsAll: () => [...ALL, 'workflow-runs'] as const,
  workflowRuns: (repos: readonly string[]) => [...githubKeys.workflowRunsAll(), repos] as const,
  repoInsightsAll: () => [...ALL, 'repo-insights'] as const,
  repoInsights: (ids: readonly string[]) => [...githubKeys.repoInsightsAll(), ids] as const,
  activity: (since: string) => [...ALL, 'activity', since] as const,
  prDetail: (repo: string, number: number) => [...ALL, 'pr-detail', repo, number] as const,
  runDetailAll: (repo: string, runId: number) => [...ALL, 'run-detail', repo, runId] as const,
  runDetail: (run: Pick<WorkflowRun, 'repo' | 'id' | 'attempt' | 'updatedAt'>) =>
    [...githubKeys.runDetailAll(run.repo, run.id), run.attempt, run.updatedAt] as const,
  runAttempt: (repo: string, runId: number, attempt: number) => [...ALL, 'run-attempt', repo, runId, attempt] as const,
  rerun: (run: Pick<WorkflowRun, 'repo' | 'id' | 'attempt'>) => [...ALL, 'rerun', run.repo, run.id, run.attempt] as const,
}

export function isRepoInsightsKey(key: readonly unknown[]): boolean {
  return githubKeys.repoInsightsAll().every((part, i) => key[i] === part)
}

export const appKeys = {
  update: () => ['app', 'update'] as const,
}

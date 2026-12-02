const ALL = ['github'] as const

export const githubKeys = {
  all: ALL,
  dashboard: () => [...ALL, 'dashboard'] as const,
  workflowRunsAll: () => [...ALL, 'workflow-runs'] as const,
  workflowRuns: (repos: readonly string[]) => [...githubKeys.workflowRunsAll(), repos] as const,
  prDetail: (repo: string, number: number) => [...ALL, 'pr-detail', repo, number] as const,
  runDetail: (repo: string, runId: number, attempt?: number) =>
    [...ALL, 'run-detail', repo, runId, ...(attempt === undefined ? [] : [attempt])] as const,
  runAttempt: (repo: string, runId: number, attempt: number) => [...ALL, 'run-attempt', repo, runId, attempt] as const,
}

export const appKeys = {
  update: () => ['app', 'update'] as const,
}

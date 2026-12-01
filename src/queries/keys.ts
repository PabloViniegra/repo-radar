const ALL = ['github'] as const

export const githubKeys = {
  all: ALL,
  dashboard: () => [...ALL, 'dashboard'] as const,
  workflowRunsAll: () => [...ALL, 'workflow-runs'] as const,
  workflowRuns: (repos: readonly string[]) => [...githubKeys.workflowRunsAll(), repos] as const,
}

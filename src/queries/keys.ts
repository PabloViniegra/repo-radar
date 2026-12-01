const ALL = ['github'] as const

export const githubKeys = {
  all: ALL,
  dashboard: () => [...ALL, 'dashboard'] as const,
  workflowRuns: (repos: readonly string[]) => [...ALL, 'workflow-runs', repos] as const,
}

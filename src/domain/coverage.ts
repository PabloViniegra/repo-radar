import type { DashboardCoverage, DashboardScope, SyncError } from './types'

const labels: Record<DashboardScope, string> = {
  repos: 'repositorios',
  reviewRequested: 'revisiones solicitadas',
  myPrs: 'PRs creados por ti',
  assignedPrs: 'PRs asignados',
  assignedIssues: 'issues asignados',
  myIssues: 'issues creados por ti',
  repoIssues: 'issues en tus repositorios',
}

export const overviewScopes: readonly DashboardScope[] = ['repos', 'reviewRequested', 'myPrs', 'assignedPrs', 'assignedIssues']

export function describeCoverage(coverage: DashboardCoverage, scopes: readonly DashboardScope[]) {
  const incomplete = scopes.filter((scope) => coverage[scope] === 'incomplete')
  const limited = scopes.filter((scope) => coverage[scope] === 'limited')

  const error: SyncError | null = incomplete.length
    ? { kind: 'other', message: `GitHub devolvió datos incompletos para ${incomplete.map((scope) => labels[scope]).join(', ')}.` }
    : null

  const limit = limited.length
    ? `Hay más resultados fuera de la consulta: ${limited.map((scope) => `${labels[scope]} (hasta ${scope === 'repos' ? '100 por actividad' : '50'})`).join(', ')}.`
    : null

  return { error, limit }
}

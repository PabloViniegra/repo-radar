import type { WorkflowInsight } from './ciInsights'
import { isRunFailed } from './state'
import type { ActivityTotals, WorkflowRun } from './types'

export const ACTIVITY_PERIODS = ['day', 'week'] as const

export type ActivityPeriod = (typeof ACTIVITY_PERIODS)[number]

export interface ActivitySearches {
  merged: string
  opened: string
  closedIssues: string
}

export interface CiRecovery {
  key: string
  repo: string
  name: string
  url: string
  fixedAt: string
}

export function activitySince(period: ActivityPeriod, now = new Date()): string {
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate())

  if (period === 'week') start.setDate(start.getDate() - 6)

  return start.toISOString()
}

export function activitySearches(since: string): ActivitySearches {
  const bound = since.replace(/(\.\d{3})?Z$/, '+00:00')

  return {
    merged: `is:pr author:@me merged:>=${bound}`,
    opened: `is:pr author:@me created:>=${bound}`,
    closedIssues: `is:issue is:closed involves:@me closed:>=${bound}`,
  }
}

export function ciRecoveries(runs: WorkflowRun[], since: string): CiRecovery[] {
  const groups = new Map<string, WorkflowRun[]>()

  for (const run of runs) {
    if (!run.isDefaultBranch || run.status !== 'completed' || (run.conclusion !== 'success' && !isRunFailed(run))) continue

    const key = `${run.repo}|${run.name}`

    groups.set(key, [...(groups.get(key) ?? []), run])
  }

  const recoveries: CiRecovery[] = []

  for (const [key, group] of groups) {
    const sorted = [...group].sort((a, b) => a.createdAt.localeCompare(b.createdAt))

    for (let i = sorted.length - 1; i > 0; i--) {
      const fix = sorted[i]

      if (fix.createdAt < since) break

      if (fix.conclusion === 'success' && isRunFailed(sorted[i - 1])) {
        recoveries.push({ key, repo: fix.repo, name: fix.name, url: fix.url, fixedAt: fix.createdAt })
        break
      }
    }
  }

  return recoveries.sort((a, b) => b.fixedAt.localeCompare(a.fixedAt))
}

export function ciBreakages(insights: WorkflowInsight[], since: string): WorkflowInsight[] {
  return insights.filter((insight) => insight.streak && !insight.streak.atLeast && insight.streak.since >= since)
}

function count(n: number, one: string, many: string): string {
  return n ? `${n} ${n === 1 ? one : many}` : ''
}

export function activitySummary(totals: ActivityTotals, recovered: number, broken: number): string {
  const parts = [
    count(totals.merged, 'PR fusionado', 'PRs fusionados'),
    count(totals.opened, 'PR abierto', 'PRs abiertos'),
    count(totals.closedIssues, 'issue cerrado', 'issues cerrados'),
    count(recovered, 'workflow recuperado', 'workflows recuperados'),
    count(broken, 'workflow en rojo', 'workflows en rojo'),
  ].filter(Boolean)

  return parts.length ? parts.join(' · ') : 'Sin actividad registrada'
}

import { isRunActive, isRunFailed, runMeta, type UiState } from './state'
import { absoluteTime } from './time'
import type { WorkflowRun } from './types'

const RECENT_RUNS_LIMIT = 60

export type RerunMode = 'failed' | 'all'

const EVENT_LABELS = {
  push: 'push',
  pull_request: 'PR',
  pull_request_target: 'PR',
  workflow_dispatch: 'manual',
  schedule: 'programado',
  release: 'release',
  merge_group: 'cola de merge',
  workflow_run: 'tras otro workflow',
  repository_dispatch: 'externo',
} as const satisfies Record<string, string>

function isKnownEvent(event: string): event is keyof typeof EVENT_LABELS {
  return Object.prototype.hasOwnProperty.call(EVENT_LABELS, event)
}

export function runEventLabel(event: string): string {
  return isKnownEvent(event) ? EVENT_LABELS[event] : event.replace(/_/g, ' ')
}

export type RunAttempt = Pick<WorkflowRun, 'id' | 'attempt' | 'sha' | 'status' | 'conclusion'>

export function previousAttempt(run: RunAttempt): number | null {
  return run.status === 'completed' && run.conclusion === 'success' && run.attempt > 1 ? run.attempt - 1 : null
}

export function passedOnRetry(run: RunAttempt, earlier: RunAttempt): boolean {
  return previousAttempt(run) === earlier.attempt && run.id === earlier.id && !!run.sha && run.sha === earlier.sha && isRunFailed(earlier)
}

export function rerunMode(run: WorkflowRun): RerunMode | null {
  if (run.status !== 'completed') return null

  return isRunFailed(run) ? 'failed' : 'all'
}

/** Covers `pull_request`, `pull_request_target` and the review events. */
export function isPullRequestEvent(event: string): boolean {
  return event.startsWith('pull_request')
}

// GitHub empties `pull_requests` once a PR closes, and tag pushes report the tag as `head_branch`.
// So the default branch and open PR branches get their own slot, while tags and PR-less branches
// share one slot per workflow that the next default-branch run supersedes.
export function latestRuns(runs: WorkflowRun[]): WorkflowRun[] {
  const seen = new Map<string, WorkflowRun>()

  for (const run of [...runs].sort((a, b) => b.createdAt.localeCompare(a.createdAt))) {
    if (isPullRequestEvent(run.event) && !run.hasOpenPr) continue

    const workflow = `${run.repo}|${run.name}`

    if (run.isDefaultBranch) {
      if (!seen.has(`${workflow}|default`)) seen.set(`${workflow}|default`, run)
    } else if (run.hasOpenPr) {
      if (!seen.has(`${workflow}|pr|${run.branch}`)) seen.set(`${workflow}|pr|${run.branch}`, run)
    } else if (!seen.has(`${workflow}|default`) && !seen.has(`${workflow}|other`)) {
      seen.set(`${workflow}|other`, run)
    }
  }

  return [...seen.values()]
}

export function failingRuns(runs: WorkflowRun[]): WorkflowRun[] {
  return latestRuns(runs)
    .filter(isRunFailed)
    .sort((a, b) => Number(b.isDefaultBranch) - Number(a.isDefaultBranch) || b.updatedAt.localeCompare(a.updatedAt))
}

export function activeRuns(runs: WorkflowRun[]): WorkflowRun[] {
  return runs.filter(isRunActive)
}

export function recentRuns(runs: WorkflowRun[]): WorkflowRun[] {
  return [...runs].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, RECENT_RUNS_LIMIT)
}

export const RUN_HISTORY_LIMIT = 10

export interface StatusBarEntry {
  id: string
  state: UiState
  tooltip: string
}

export function runHistoryKey(run: Pick<WorkflowRun, 'repo' | 'name' | 'branch'>): string {
  return `${run.repo}|${run.name}|${run.branch}`
}

export function runHistories(runs: WorkflowRun[]): Map<string, WorkflowRun[]> {
  const groups = new Map<string, WorkflowRun[]>()

  for (const run of [...runs].sort((a, b) => a.createdAt.localeCompare(b.createdAt))) {
    const key = runHistoryKey(run)
    const group = groups.get(key)

    if (group) group.push(run)
    else groups.set(key, [run])
  }

  return groups
}

export function historyUntil(history: WorkflowRun[], run: WorkflowRun): WorkflowRun[] {
  const end = history.findIndex((entry) => entry.id === run.id)

  return end < 0 ? [] : history.slice(Math.max(0, end + 1 - RUN_HISTORY_LIMIT), end + 1)
}

export function historyEntries(history: WorkflowRun[]): StatusBarEntry[] {
  return history.map((run) => ({ id: String(run.id), state: runMeta(run).state, tooltip: `#${run.runNumber} · ${runMeta(run).label} · ${absoluteTime(run.createdAt)}` }))
}

export function historySummary(history: WorkflowRun[]): string {
  const ok = history.filter((run) => runMeta(run).state === 'ok').length
  const failed = history.filter(isRunFailed).length
  const other = history.length - ok - failed
  const parts = [`${ok} ${ok === 1 ? 'correcta' : 'correctas'}`, `${failed} ${failed === 1 ? 'fallida' : 'fallidas'}`]

  if (other) parts.push(`${other} ${other === 1 ? 'otra' : 'otras'}`)

  return `${history.length} ejecuciones recientes cargadas en ${history[0]?.branch ?? ''}: ${parts.join(', ')}`
}

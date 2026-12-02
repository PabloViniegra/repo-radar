import { isRunActive, isRunFailed } from './state'
import type { WorkflowRun } from './types'

const RECENT_RUNS_LIMIT = 60

export type RerunMode = 'failed' | 'all'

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

/** Latest run per (repo, workflow, branch): what is actually broken right now. */
export function latestRuns(runs: WorkflowRun[]): WorkflowRun[] {
  const seen = new Map<string, WorkflowRun>()

  for (const run of [...runs].sort((a, b) => b.createdAt.localeCompare(a.createdAt))) {
    const key = `${run.repo}|${run.name}|${run.branch}`

    if (!seen.has(key)) seen.set(key, run)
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

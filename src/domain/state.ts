/**
 * Single source of truth for state → color token + Octicon + label.
 * Mirrors the "Canonical mapping" table in DESIGN.md › Colors.
 */
import type { CiState, Issue, PullRequest, Repo, ReviewDecision, WorkflowRun } from './types'

export type UiState = 'open' | 'merged' | 'closed' | 'pending' | 'draft' | 'info'

export interface StateMeta {
  state: UiState
  icon: string
  label: string
}

export function ciMeta(ci: CiState): StateMeta | null {
  switch (ci) {
    case 'SUCCESS':
      return { state: 'open', icon: 'check-circle-fill', label: 'CI passing' }
    case 'FAILURE':
    case 'ERROR':
      return { state: 'closed', icon: 'x-circle-fill', label: 'CI failing' }
    case 'PENDING':
    case 'EXPECTED':
      return { state: 'pending', icon: 'dot-fill', label: 'CI running' }
    default:
      return null
  }
}

export function isFailing(ci: CiState): boolean {
  return ci === 'FAILURE' || ci === 'ERROR'
}

export function prMeta(pr: PullRequest): StateMeta {
  if (pr.state === 'MERGED') return { state: 'merged', icon: 'git-merge', label: 'Merged' }

  if (pr.state === 'CLOSED') return { state: 'closed', icon: 'git-pull-request-closed', label: 'Closed' }

  if (pr.isDraft) return { state: 'draft', icon: 'git-pull-request-draft', label: 'Draft' }

  return { state: 'open', icon: 'git-pull-request', label: 'Open' }
}

export function issueMeta(issue: Issue): StateMeta {
  if (issue.state === 'OPEN') return { state: 'open', icon: 'issue-opened', label: 'Open' }

  if (issue.stateReason === 'NOT_PLANNED') return { state: 'draft', icon: 'skip', label: 'Not planned' }

  return { state: 'merged', icon: 'issue-closed', label: 'Completed' }
}

export function reviewMeta(decision: ReviewDecision): StateMeta | null {
  switch (decision) {
    case 'APPROVED':
      return { state: 'open', icon: 'check', label: 'Approved' }
    case 'CHANGES_REQUESTED':
      return { state: 'closed', icon: 'file-diff', label: 'Changes requested' }
    case 'REVIEW_REQUIRED':
      return { state: 'pending', icon: 'eye', label: 'Review required' }
    default:
      return null
  }
}

const RUNNING = new Set(['queued', 'in_progress', 'waiting', 'requested', 'pending'])

export function isRunActive(run: WorkflowRun): boolean {
  return RUNNING.has(run.status)
}

export function isRunFailed(run: WorkflowRun): boolean {
  return run.status === 'completed' && ['failure', 'timed_out', 'startup_failure'].includes(run.conclusion ?? '')
}

export function runMeta(run: WorkflowRun): StateMeta {
  if (isRunActive(run)) {
    return { state: 'pending', icon: 'dot-fill', label: run.status === 'queued' ? 'Queued' : 'In progress' }
  }

  switch (run.conclusion) {
    case 'success':
      return { state: 'open', icon: 'check-circle-fill', label: 'Success' }
    case 'failure':
    case 'startup_failure':
      return { state: 'closed', icon: 'x-circle-fill', label: 'Failed' }
    case 'timed_out':
      return { state: 'closed', icon: 'x-circle-fill', label: 'Timed out' }
    case 'action_required':
      return { state: 'pending', icon: 'alert', label: 'Action required' }
    case 'cancelled':
      return { state: 'draft', icon: 'stop', label: 'Cancelled' }
    default:
      return { state: 'draft', icon: 'skip', label: run.conclusion ? capitalize(run.conclusion) : 'Skipped' }
  }
}

const NINETY_DAYS = 90 * 24 * 60 * 60 * 1000

/** Aggregate repo health, in DESIGN.md priority order. */
export function repoHealth(repo: Repo, reviewRequestedRepos: Set<string>): StateMeta & { pulse: boolean } {
  if (isFailing(repo.ci)) return { state: 'closed', icon: 'x-circle-fill', label: 'CI failing', pulse: false }

  if (reviewRequestedRepos.has(repo.nameWithOwner)) {
    return { state: 'pending', icon: 'eye', label: 'Review requested', pulse: false }
  }

  if (repo.ci === 'PENDING' || repo.ci === 'EXPECTED') {
    return { state: 'pending', icon: 'dot-fill', label: 'CI running', pulse: true }
  }

  const stale = !repo.pushedAt || Date.now() - new Date(repo.pushedAt).getTime() > NINETY_DAYS

  if (repo.isArchived || stale) {
    return { state: 'draft', icon: 'archive', label: repo.isArchived ? 'Archived' : 'Inactive', pulse: false }
  }

  return { state: 'open', icon: 'check-circle-fill', label: 'Healthy', pulse: false }
}

/** Sort weight for "health" ordering (lower = more urgent). */
export const HEALTH_WEIGHT: Record<UiState, number> = {
  closed: 0,
  pending: 1,
  open: 2,
  info: 3,
  merged: 4,
  draft: 5,
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1).replace(/_/g, ' ')
}

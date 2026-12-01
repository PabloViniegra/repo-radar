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
      return { state: 'open', icon: 'check-circle-fill', label: 'CI correcta' }
    case 'FAILURE':
    case 'ERROR':
      return { state: 'closed', icon: 'x-circle-fill', label: 'CI fallando' }
    case 'PENDING':
    case 'EXPECTED':
      return { state: 'pending', icon: 'dot-fill', label: 'CI en curso' }
    default:
      return null
  }
}

export function isFailing(ci: CiState): boolean {
  return ci === 'FAILURE' || ci === 'ERROR'
}

export function prMeta(pr: PullRequest): StateMeta {
  if (pr.state === 'MERGED') return { state: 'merged', icon: 'git-merge', label: 'Fusionado' }

  if (pr.state === 'CLOSED') return { state: 'closed', icon: 'git-pull-request-closed', label: 'Cerrado' }

  if (pr.isDraft) return { state: 'draft', icon: 'git-pull-request-draft', label: 'Borrador' }

  return { state: 'open', icon: 'git-pull-request', label: 'Abierto' }
}

export function issueMeta(issue: Issue): StateMeta {
  if (issue.state === 'OPEN') return { state: 'open', icon: 'issue-opened', label: 'Abierto' }

  if (issue.stateReason === 'NOT_PLANNED') return { state: 'draft', icon: 'skip', label: 'No planeado' }

  return { state: 'merged', icon: 'issue-closed', label: 'Completado' }
}

export function reviewMeta(decision: ReviewDecision): StateMeta | null {
  switch (decision) {
    case 'APPROVED':
      return { state: 'open', icon: 'check', label: 'Aprobado' }
    case 'CHANGES_REQUESTED':
      return { state: 'closed', icon: 'file-diff', label: 'Cambios solicitados' }
    case 'REVIEW_REQUIRED':
      return { state: 'pending', icon: 'eye', label: 'Revisión requerida' }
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
    return { state: 'pending', icon: 'dot-fill', label: run.status === 'queued' ? 'En cola' : 'En curso' }
  }

  switch (run.conclusion) {
    case 'success':
      return { state: 'open', icon: 'check-circle-fill', label: 'Correcto' }
    case 'failure':
    case 'startup_failure':
      return { state: 'closed', icon: 'x-circle-fill', label: 'Fallido' }
    case 'timed_out':
      return { state: 'closed', icon: 'x-circle-fill', label: 'Tiempo agotado' }
    case 'action_required':
      return { state: 'pending', icon: 'alert', label: 'Acción requerida' }
    case 'cancelled':
      return { state: 'draft', icon: 'stop', label: 'Cancelado' }
    default:
      return { state: 'draft', icon: 'skip', label: run.conclusion ? capitalize(run.conclusion) : 'Omitido' }
  }
}

const NINETY_DAYS = 90 * 24 * 60 * 60 * 1000

/** Aggregate repo health, in DESIGN.md priority order. */
export function repoHealth(repo: Repo, reviewRequestedRepos: Set<string>): StateMeta & { pulse: boolean } {
  if (isFailing(repo.ci)) return { state: 'closed', icon: 'x-circle-fill', label: 'CI fallando', pulse: false }

  if (reviewRequestedRepos.has(repo.nameWithOwner)) {
    return { state: 'pending', icon: 'eye', label: 'Revisión pendiente', pulse: false }
  }

  if (repo.ci === 'PENDING' || repo.ci === 'EXPECTED') {
    return { state: 'pending', icon: 'dot-fill', label: 'CI en curso', pulse: true }
  }

  const stale = !repo.pushedAt || Date.now() - new Date(repo.pushedAt).getTime() > NINETY_DAYS

  if (repo.isArchived || stale) {
    return { state: 'draft', icon: 'archive', label: repo.isArchived ? 'Archivado' : 'Inactivo', pulse: false }
  }

  return { state: 'open', icon: 'check-circle-fill', label: 'Correcto', pulse: false }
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

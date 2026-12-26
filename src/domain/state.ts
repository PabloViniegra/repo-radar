import type { IconName } from './icons'
/**
 * Single source of truth for state → color token + icon + label.
 * Mirrors the "Canonical mapping" table in DESIGN.md › Colors.
 */
import type { CiState, Issue, PullRequest, Repo, ReviewDecision, WorkflowRun } from './types'

export type UiState = 'alert' | 'caution' | 'ok' | 'done' | 'idle'

export interface StateMeta {
  state: UiState
  icon: IconName
  label: string
}

export function ciMeta(ci: CiState): StateMeta | null {
  switch (ci) {
    case 'SUCCESS':
      return { state: 'ok', icon: 'check-circle-fill', label: 'CI correcta' }
    case 'FAILURE':
    case 'ERROR':
      return { state: 'alert', icon: 'x-circle-fill', label: 'CI fallando' }
    case 'PENDING':
    case 'EXPECTED':
      return { state: 'caution', icon: 'dot-fill', label: 'CI en curso' }
    default:
      return null
  }
}

export function isFailing(ci: CiState): boolean {
  return ci === 'FAILURE' || ci === 'ERROR'
}

export function prMeta(pr: PullRequest): StateMeta {
  if (pr.state === 'MERGED') return { state: 'done', icon: 'git-merge', label: 'Fusionado' }

  if (pr.state === 'CLOSED') return { state: 'idle', icon: 'git-pull-request-closed', label: 'Cerrado' }

  if (pr.isDraft) return { state: 'idle', icon: 'git-pull-request-draft', label: 'Borrador' }

  return { state: 'ok', icon: 'git-pull-request', label: 'Abierto' }
}

export function issueMeta(issue: Issue): StateMeta {
  if (issue.state === 'OPEN') return { state: 'ok', icon: 'issue-opened', label: 'Abierto' }

  if (issue.stateReason === 'NOT_PLANNED') return { state: 'idle', icon: 'skip', label: 'No planeado' }

  if (issue.stateReason === 'DUPLICATE') return { state: 'idle', icon: 'skip', label: 'Duplicado' }

  return { state: 'done', icon: 'issue-closed', label: 'Completado' }
}

export function reviewMeta(decision: ReviewDecision): StateMeta | null {
  switch (decision) {
    case 'APPROVED':
      return { state: 'ok', icon: 'check', label: 'Aprobado' }
    case 'CHANGES_REQUESTED':
      return { state: 'caution', icon: 'file-diff', label: 'Cambios solicitados' }
    case 'REVIEW_REQUIRED':
      return { state: 'caution', icon: 'eye', label: 'Revisión requerida' }
    default:
      return null
  }
}

const RUNNING = new Set(['queued', 'in_progress', 'waiting', 'requested', 'pending'])

export function isRunActive(run: WorkflowRun): boolean {
  return RUNNING.has(run.status)
}

export function isRunFailed(run: Pick<WorkflowRun, 'status' | 'conclusion'>): boolean {
  return run.status === 'completed' && ['failure', 'timed_out', 'startup_failure'].includes(run.conclusion ?? '')
}

export function runMeta(run: WorkflowRun): StateMeta {
  if (isRunActive(run)) {
    return { state: 'caution', icon: 'dot-fill', label: run.status === 'queued' ? 'En cola' : 'En curso' }
  }

  switch (run.conclusion) {
    case 'success':
      return { state: 'ok', icon: 'check-circle-fill', label: 'Correcto' }
    case 'failure':
    case 'startup_failure':
      return { state: 'alert', icon: 'x-circle-fill', label: 'Fallido' }
    case 'timed_out':
      return { state: 'alert', icon: 'x-circle-fill', label: 'Tiempo agotado' }
    case 'action_required':
      return { state: 'caution', icon: 'alert', label: 'Acción requerida' }
    case 'cancelled':
      return { state: 'idle', icon: 'stop', label: 'Cancelado' }
    default:
      return { state: 'idle', icon: 'skip', label: run.conclusion ? capitalize(run.conclusion) : 'Omitido' }
  }
}

const NINETY_DAYS = 90 * 24 * 60 * 60 * 1000

/** Aggregate repo health, in DESIGN.md priority order. */
// captioned: the state is not shown anywhere else in a repo row (CI has its column, archived its icon).
export interface RepoHealth extends StateMeta {
  pulse: boolean
  captioned: boolean
}

export function repoHealth(repo: Repo, reviewRequestedRepos: Set<string>): RepoHealth {
  if (isFailing(repo.ci)) return { state: 'alert', icon: 'x-circle-fill', label: 'CI fallando', pulse: false, captioned: false }

  if (reviewRequestedRepos.has(repo.nameWithOwner)) {
    return { state: 'caution', icon: 'eye', label: 'Revisión pendiente', pulse: false, captioned: true }
  }

  if (repo.ci === 'PENDING' || repo.ci === 'EXPECTED') {
    return { state: 'caution', icon: 'dot-fill', label: 'CI en curso', pulse: true, captioned: false }
  }

  const stale = !repo.pushedAt || Date.now() - new Date(repo.pushedAt).getTime() > NINETY_DAYS

  if (repo.isArchived || stale) {
    return { state: 'idle', icon: 'archive', label: repo.isArchived ? 'Archivado' : 'Inactivo', pulse: false, captioned: !repo.isArchived }
  }

  return { state: 'ok', icon: 'check-circle-fill', label: 'Correcto', pulse: false, captioned: false }
}

/** Sort weight for "health" ordering (lower = more urgent). */
export const HEALTH_WEIGHT: Record<UiState, number> = {
  alert: 0,
  caution: 1,
  ok: 2,
  done: 3,
  idle: 4,
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1).replace(/_/g, ' ')
}

import type { AttentionItem } from './attention'
import type { IconName } from './icons'
import type { UiState } from './state'
import type {
  MergeableState,
  PrCheck,
  PullRequest,
  PullRequestDetail,
  WorkflowJob,
  WorkflowRun,
  WorkflowRunDetail,
  WorkflowStep,
} from './types'

export type PeekTarget =
  | { kind: 'pr'; pr: PullRequest }
  | { kind: 'run'; run: WorkflowRun; focusFailure?: true }

export interface QuickEvePrompt {
  label: string
  prompt: string
}

export interface BadgeMeta {
  label: string
  state: UiState
  icon: IconName
}

export function isSamePeekTarget(a: PeekTarget | null, b: PeekTarget | null): boolean {
  if (!a || !b || a.kind !== b.kind) return false

  if (a.kind === 'pr' && b.kind === 'pr') return a.pr.id === b.pr.id

  return a.kind === 'run' && b.kind === 'run' && a.run.id === b.run.id && a.focusFailure === b.focusFailure
}

export function resolveAttentionPeekTarget(
  item: AttentionItem,
  data: { failingRuns: readonly WorkflowRun[]; prs: readonly PullRequest[] },
): PeekTarget | null {
  const colon = item.id.indexOf(':')
  const prefix = colon === -1 ? '' : item.id.slice(0, colon)
  const rawId = colon === -1 ? '' : item.id.slice(colon + 1)

  if (prefix === 'ci') {
    if (!item.headSha) return null

    const run = data.failingRuns.find((r) => r.repo === item.repo && r.isDefaultBranch && r.sha === item.headSha)

    return run ? { kind: 'run', run, focusFailure: true } : null
  }

  if (prefix === 'rr' || prefix === 'prci' || prefix === 'cr' || prefix === 'ready' || prefix === 'stale') {
    const pr = data.prs.find((p) => p.id === rawId)

    return pr ? { kind: 'pr', pr } : null
  }

  return null
}

export function splitRepo(full: string): { owner: string; name: string } | null {
  const parts = full.split('/')

  if (parts.length !== 2 || !parts[0] || !parts[1]) return null

  return { owner: parts[0], name: parts[1] }
}

export function prCheckoutCommand(pr: PullRequest): string {
  return `gh pr checkout ${pr.number} -R ${pr.repo}`
}

export function safeExternalUrl(raw: string | null | undefined): string | null {
  const trimmed = raw?.trim()

  if (!trimmed) return null

  try {
    const parsed = new URL(trimmed)

    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.href : null
  } catch {
    return null
  }
}

export function mergeableMeta(state: MergeableState): BadgeMeta {
  switch (state) {
    case 'MERGEABLE':
      return { label: 'Sin conflictos', state: 'ok', icon: 'check-circle' }
    case 'CONFLICTING':
      return { label: 'Conflictos de merge', state: 'alert', icon: 'alert' }
    case 'UNKNOWN':
      return { label: 'Comprobando merge…', state: 'idle', icon: 'clock' }
  }
}

const FAILING_CONCLUSIONS = new Set([
  'failure',
  'timed_out',
  'action_required',
  'startup_failure',
  'FAILURE',
  'ERROR',
  'TIMED_OUT',
  'ACTION_REQUIRED',
  'STARTUP_FAILURE',
])

const PASSING_CONCLUSIONS = new Set(['success', 'neutral', 'skipped', 'SUCCESS', 'NEUTRAL', 'SKIPPED'])

export function isJobFailing(job: Pick<WorkflowJob, 'conclusion'>): boolean {
  return !!job.conclusion && FAILING_CONCLUSIONS.has(job.conclusion)
}

export function isCheckFailing(check: Pick<PrCheck, 'status' | 'conclusion'>): boolean {
  return !!check.conclusion && FAILING_CONCLUSIONS.has(check.conclusion)
}

export function isCheckPending(check: Pick<PrCheck, 'status' | 'conclusion'>): boolean {
  return !check.conclusion || check.status === 'IN_PROGRESS' || check.status === 'QUEUED' || check.status === 'PENDING'
}

export function checkState(check: Pick<PrCheck, 'status' | 'conclusion'>): BadgeMeta {
  if (isCheckFailing(check)) return { label: check.conclusion ?? 'Error', state: 'alert', icon: 'x-circle-fill' }

  if (isCheckPending(check)) return { label: 'En curso', state: 'caution', icon: 'clock' }

  if (check.conclusion && PASSING_CONCLUSIONS.has(check.conclusion)) {
    return { label: 'Correcto', state: 'ok', icon: 'check-circle-fill' }
  }

  return { label: check.conclusion ?? check.status, state: 'idle', icon: 'dot-fill' }
}

export function jobState(job: Pick<WorkflowJob, 'status' | 'conclusion'>): BadgeMeta {
  if (job.status !== 'completed') return { label: 'En curso', state: 'caution', icon: 'clock' }

  if (job.conclusion && FAILING_CONCLUSIONS.has(job.conclusion)) {
    return { label: 'Falló', state: 'alert', icon: 'x-circle-fill' }
  }

  if (job.conclusion === 'success') return { label: 'Correcto', state: 'ok', icon: 'check-circle-fill' }

  if (job.conclusion === 'cancelled' || job.conclusion === 'skipped') {
    return { label: job.conclusion === 'cancelled' ? 'Cancelado' : 'Omitido', state: 'idle', icon: 'skip' }
  }

  return { label: job.conclusion ?? job.status, state: 'idle', icon: 'dot-fill' }
}

export function isStepFailing(step: WorkflowStep): boolean {
  return !!step.conclusion && FAILING_CONCLUSIONS.has(step.conclusion)
}

function checkOrder(check: PrCheck): number {
  if (isCheckFailing(check)) return 0

  if (isCheckPending(check)) return 1

  return 2
}

export function sortChecks(checks: readonly PrCheck[]): PrCheck[] {
  return [...checks].sort((a, b) => checkOrder(a) - checkOrder(b) || a.name.localeCompare(b.name))
}

function jobOrder(job: WorkflowJob): number {
  if (job.conclusion && FAILING_CONCLUSIONS.has(job.conclusion)) return 0

  if (job.status !== 'completed') return 1

  return 2
}

export function sortJobs(jobs: readonly WorkflowJob[]): WorkflowJob[] {
  return [...jobs].sort((a, b) => jobOrder(a) - jobOrder(b) || a.name.localeCompare(b.name))
}

export function failureLocation(jobs: readonly WorkflowJob[]): { jobId: number; stepNumber: number | null } | null {
  const failingJobs = sortJobs(jobs).filter(isJobFailing)

  for (const job of failingJobs) {
    const step = job.steps.filter(isStepFailing).sort((a, b) => a.number - b.number)[0]

    if (step) return { jobId: job.id, stepNumber: step.number }
  }

  return failingJobs.length ? { jobId: failingJobs[0].id, stepNumber: null } : null
}

export interface ChecksSummary {
  failed: number
  pending: number
  passed: number
}

export type EveFailedJob = {
  name: string
  failedSteps: string[]
}

export type EveRunAnnotation = {
  job: string
  path: string
  line: number
  message: string
}

export type EvePrComment = {
  author: string
  snippet: string
}

export type EveRunSummary = {
  failedJobs: EveFailedJob[]
  annotations: EveRunAnnotation[]
}

export type EvePrSummary = {
  mergeable: MergeableState
  branch: string
  diffStats: string
  failedChecks: string[]
  changedFiles: string[]
  recentComments: EvePrComment[]
}

export function summarizeChecks(checks: readonly PrCheck[]): ChecksSummary {
  let failed = 0
  let pending = 0
  let passed = 0

  for (const check of checks) {
    if (isCheckFailing(check)) failed += 1
    else if (isCheckPending(check)) pending += 1
    else if (check.conclusion && PASSING_CONCLUSIONS.has(check.conclusion)) passed += 1
  }

  return { failed, pending, passed }
}

export function truncateText(raw: string, maxChars = 280): string {
  const clean = raw.replace(/\r\n/g, '\n').trim()

  if (clean.length <= maxChars) return clean

  return `${clean.slice(0, maxChars - 1).trimEnd()}…`
}

export function summarizeRunForEve(detail: WorkflowRunDetail): EveRunSummary {
  const failedJobs = sortJobs(detail.jobs)
    .filter((job) => job.conclusion && FAILING_CONCLUSIONS.has(job.conclusion))
    .slice(0, 6)
    .map((job) => ({
      name: job.name,
      failedSteps: job.steps.filter(isStepFailing).map((s) => s.name).slice(0, 5),
    }))

  const annotations = detail.annotations.slice(0, 8).map((a) => ({
    job: a.jobName,
    path: a.path,
    line: a.startLine,
    message: truncateText(a.message, 200),
  }))

  return { failedJobs, annotations }
}

export function summarizePrForEve(detail: PullRequestDetail): EvePrSummary {
  return {
    mergeable: detail.mergeable,
    branch: `${detail.headRefName} -> ${detail.baseRefName}`,
    diffStats: `+${detail.additions} -${detail.deletions} (${detail.changedFiles} files)`,
    failedChecks: detail.checks.filter(isCheckFailing).map((c) => c.name).slice(0, 8),
    changedFiles: detail.files.slice(0, 12).map((f) => `${f.path} (+${f.additions}/-${f.deletions})`),
    recentComments: detail.comments.slice(-3).map((c) => ({
      author: c.author,
      snippet: truncateText(c.body, 180),
    })),
  }
}

export function eveQuickPrompts(target: PeekTarget): QuickEvePrompt[] {
  if (target.kind === 'run') {
    return [
      {
        label: 'Explicar fallo',
        prompt: `Analiza los jobs y anotaciones fallidas de "${target.run.name}" (#${target.run.runNumber}) en ${target.run.repo} y dime la causa más probable y cómo arreglarlo.`,
      },
      {
        label: '¿Flaky o real?',
        prompt: `Con los jobs fallidos de "${target.run.name}" (#${target.run.runNumber}) en ${target.run.repo}, ¿parece un fallo flaky que merece re-run o un error real en el código?`,
      },
    ]
  }

  return [
    {
      label: 'Resumir para revisar',
      prompt: `Resume el PR ${target.pr.repo}#${target.pr.number} ("${target.pr.title}") usando sus archivos, checks y comentarios para poder revisarlo en 30 segundos.`,
    },
    {
      label: 'Riesgos y bloqueo',
      prompt: `Revisa el estado del PR ${target.pr.repo}#${target.pr.number}: checks fallidos, conflictos y últimos comentarios. ¿Qué bloquea el merge ahora mismo?`,
    },
  ]
}

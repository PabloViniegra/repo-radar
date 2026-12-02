import type { IconName } from './icons'
import type { AttentionItem } from './attention'
import { summarizePrForEve, summarizeRunForEve } from './peek'
import type { MergeableState, PullRequest, PullRequestDetail, Repo, WorkflowRun, WorkflowRunDetail } from './types'

export const DEFAULT_EVE_URL = 'https://github-manager-eve.vercel.app'

export const EVE_STARTER_PROMPTS = [
  '¿Qué necesita atención ahora mismo en mis repos?',
  'Resume los fallos recientes de GitHub Actions.',
  '¿Qué pull requests están pendientes de revisión?',
] as const

export type AgentContext =
  | { kind: 'repo'; repo: Repo }
  | { kind: 'pr'; pr: PullRequest; detail?: PullRequestDetail }
  | { kind: 'run'; run: WorkflowRun; detail?: WorkflowRunDetail }
  | { kind: 'attention'; item: AttentionItem }

export type ToolTone = 'caution' | 'ok' | 'alert' | 'idle'

export interface ToolStateMeta {
  label: string
  tone: ToolTone
  icon: IconName
  active: boolean
}

export interface InteractionAnswer {
  interactionId: string
  optionId: string
}

export type InteractionPhase = 'active' | 'queued' | 'sending' | 'settled'

export interface InteractionPhaseInput {
  interactionId: string
  status: 'open' | 'settled'
  answered: boolean
  pendingId: string | null
  activePromptId: string | null
}

export interface InteractionMeta {
  title: string
  icon: IconName
  waitingLabel: string
}

export interface InteractionOutcomeMeta {
  label: string
  tone: ToolTone
  icon: IconName
}

export type ActivityPhase = 'idle' | 'resuming' | 'thinking' | 'reasoning' | 'tool' | 'waiting' | 'writing'

export interface ActivitySummary {
  label: string
  phase: ActivityPhase
  active: boolean
}

export type ActivityPartInput =
  | { readonly type: 'text'; readonly state?: 'done' | 'streaming' }
  | { readonly type: 'reasoning'; readonly state?: 'done' | 'streaming' }
  | { readonly type: 'file' }
  | { readonly type: 'interaction'; readonly status: 'open' | 'settled'; readonly request?: { readonly kind: string } }
  | {
      readonly type: 'tool'
      readonly name: string
      readonly label: string
      readonly state: string
      readonly hidden?: true
      readonly interaction?: { readonly status: 'open' | 'settled'; readonly request?: { readonly kind: string } }
    }

/** Normalise an Eve deployment URL, rejecting unsupported schemes. */
export function normalizeEveUrl(raw: string): string {
  const trimmed = raw.trim().replace(/\/+$/, '')

  if (!trimmed) return ''

  try {
    const parsed = new URL(trimmed)
    const isLocal = parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1'

    if (parsed.protocol === 'https:' || (parsed.protocol === 'http:' && isLocal)) {
      return `${parsed.origin}${parsed.pathname}`.replace(/\/+$/, '')
    }

    return ''
  } catch {
    return ''
  }
}

export function formatContextLabel(ctx: AgentContext): string {
  switch (ctx.kind) {
    case 'repo':
      return ctx.repo.nameWithOwner
    case 'pr':
      return `${ctx.pr.repo}#${ctx.pr.number}`
    case 'run':
      return `${ctx.run.name} #${ctx.run.runNumber} · ${ctx.run.repo}`
    case 'attention':
      return `${ctx.item.repo} · ${ctx.item.title}`
  }
}

export function defaultPromptForContext(ctx: AgentContext): string {
  switch (ctx.kind) {
    case 'repo':
      return `Resume el estado actual de ${ctx.repo.nameWithOwner} y qué requiere atención.`
    case 'pr':
      return `Analiza el PR ${ctx.pr.repo}#${ctx.pr.number} ("${ctx.pr.title}") y dime los riesgos o pasos siguientes.`
    case 'run':
      return `Investiga por qué falló el workflow "${ctx.run.name}" (#${ctx.run.runNumber}) en ${ctx.run.repo} (rama ${ctx.run.branch}).`
    case 'attention':
      return `Ayúdame a resolver este punto pendiente en ${ctx.item.repo}: ${ctx.item.title} (${ctx.item.detail}).`
  }
}

export type EveClientContext =
  | {
      source: 'repo-radar'
      viewer: string | null
    }
  | {
      source: 'repo-radar'
      viewer: string | null
      kind: 'repository'
      repo: string
      url: string
      defaultBranch: string
      openPrs: number
      openIssues: number
      ci: string
    }
  | {
      source: 'repo-radar'
      viewer: string | null
      kind: 'pull_request'
      repo: string
      number: number
      title: string
      url: string
      isDraft: boolean
      ci: string
      reviewDecision: string
      mergeable?: MergeableState
      branch?: string
      diffStats?: string
      failedChecks?: string[]
      changedFiles?: string[]
      recentComments?: { author: string; snippet: string }[]
    }
  | {
      source: 'repo-radar'
      viewer: string | null
      kind: 'workflow_run'
      repo: string
      workflow: string
      runNumber: number
      branch: string
      sha: string
      status: string
      conclusion: string
      url: string
      failedJobs?: { name: string; failedSteps: string[] }[]
      annotations?: { job: string; path: string; line: number; message: string }[]
    }
  | {
      source: 'repo-radar'
      viewer: string | null
      kind: 'attention_item'
      state: string
      repo: string
      title: string
      detail: string
      url: string
    }

export function buildClientContext(ctx: AgentContext | null, viewerLogin?: string): EveClientContext | undefined {
  if (!ctx && !viewerLogin) return undefined

  const viewer = viewerLogin ?? null

  if (!ctx) return { source: 'repo-radar', viewer }

  switch (ctx.kind) {
    case 'repo':
      return {
        source: 'repo-radar',
        viewer,
        kind: 'repository',
        repo: ctx.repo.nameWithOwner,
        url: ctx.repo.url,
        defaultBranch: ctx.repo.defaultBranch ?? '',
        openPrs: ctx.repo.openPrs,
        openIssues: ctx.repo.openIssues,
        ci: ctx.repo.ci ?? 'none',
      }
    case 'pr': {
      const base: EveClientContext = {
        source: 'repo-radar',
        viewer,
        kind: 'pull_request',
        repo: ctx.pr.repo,
        number: ctx.pr.number,
        title: ctx.pr.title,
        url: ctx.pr.url,
        isDraft: ctx.pr.isDraft,
        ci: ctx.pr.ci ?? 'none',
        reviewDecision: ctx.pr.reviewDecision ?? 'none',
      }

      if (!ctx.detail) return base

      return { ...base, ...summarizePrForEve(ctx.detail) }
    }

    case 'run': {
      const base: EveClientContext = {
        source: 'repo-radar',
        viewer,
        kind: 'workflow_run',
        repo: ctx.run.repo,
        workflow: ctx.run.name,
        runNumber: ctx.run.runNumber,
        branch: ctx.run.branch,
        sha: ctx.run.sha,
        status: ctx.run.status,
        conclusion: ctx.run.conclusion ?? 'none',
        url: ctx.run.url,
      }

      if (!ctx.detail) return base

      return { ...base, ...summarizeRunForEve(ctx.detail) }
    }

    case 'attention':
      return {
        source: 'repo-radar',
        viewer,
        kind: 'attention_item',
        state: ctx.item.state,
        repo: ctx.item.repo,
        title: ctx.item.title,
        detail: ctx.item.detail,
        url: ctx.item.url,
      }
  }
}

export function describeToolState(state: string): ToolStateMeta {
  switch (state) {
    case 'streaming':
      return { label: 'Preparando…', tone: 'caution', icon: 'sync', active: true }
    case 'pending':
    case 'running':
    case 'queued':
      return { label: 'Ejecutando…', tone: 'caution', icon: 'sync', active: true }
    case 'waiting':
    case 'awaiting-input':
      return { label: 'Requiere acción', tone: 'caution', icon: 'shield', active: true }
    case 'completed':
    case 'succeeded':
    case 'done':
      return { label: 'Completado', tone: 'ok', icon: 'check-circle', active: false }
    case 'failed':
    case 'error':
    case 'cancelled':
    case 'denied':
      return { label: 'Error', tone: 'alert', icon: 'x-circle', active: false }
    default:
      return { label: state, tone: 'idle', icon: 'dot-fill', active: false }
  }
}

export function describeActivity(
  status: 'idle' | 'busy' | 'resuming',
  parts: readonly ActivityPartInput[],
): ActivitySummary {
  if (status === 'resuming') {
    return { label: 'Recuperando sesión…', phase: 'resuming', active: true }
  }

  // Oldest first, matching the prompt queue that only lets the oldest open request be answered.
  for (const part of parts) {
    if (part.type === 'interaction' && part.status === 'open') {
      return { label: describeInteraction(part.request?.kind ?? '').waitingLabel, phase: 'waiting', active: true }
    }

    if (part.type === 'tool' && part.interaction?.status === 'open') {
      return { label: describeInteraction(part.interaction.request?.kind ?? '').waitingLabel, phase: 'waiting', active: true }
    }
  }

  if (status !== 'busy') {
    return { label: 'Listo', phase: 'idle', active: false }
  }

  for (let i = parts.length - 1; i >= 0; i -= 1) {
    const part = parts[i]

    if (part.type === 'tool' && !part.hidden && describeToolState(part.state).active) {
      return { label: `Ejecutando ${part.label || part.name}…`, phase: 'tool', active: true }
    }

    if (part.type === 'reasoning' && part.state === 'streaming') {
      return { label: 'Razonando…', phase: 'reasoning', active: true }
    }

    if (part.type === 'text' && part.state === 'streaming') {
      return { label: 'Escribiendo respuesta…', phase: 'writing', active: true }
    }
  }

  return { label: 'Pensando…', phase: 'thinking', active: true }
}

export function describeInteraction(kind: string): InteractionMeta {
  switch (kind) {
    case 'approval':
      return { title: 'Aprobación requerida', icon: 'shield', waitingLabel: 'Esperando tu aprobación…' }
    case 'question':
      return { title: 'Eve te pregunta', icon: 'question', waitingLabel: 'Esperando tu respuesta…' }
    case 'sign-in':
      return { title: 'Inicio de sesión requerido', icon: 'sign-in', waitingLabel: 'Esperando que inicies sesión…' }
    case 'budget':
      return { title: 'Límite de presupuesto', icon: 'credit-card', waitingLabel: 'Esperando tu confirmación de presupuesto…' }
    default:
      return { title: 'Confirmación requerida', icon: 'comment-discussion', waitingLabel: 'Esperando tu confirmación…' }
  }
}

export function interactionPhase(input: InteractionPhaseInput): InteractionPhase {
  if (input.status === 'settled') return 'settled'

  if (input.answered || input.pendingId === input.interactionId) return 'sending'

  if (input.activePromptId !== null && input.activePromptId !== input.interactionId) return 'queued'

  return 'active'
}

export function describeInteractionOutcome(kind: string, outcome: string | undefined): InteractionOutcomeMeta {
  switch (outcome) {
    case 'accepted':
      if (kind === 'sign-in') return { label: 'Conectado', tone: 'ok', icon: 'check-circle' }

      if (kind === 'question') return { label: 'Respondida', tone: 'ok', icon: 'check-circle' }

      return { label: 'Aprobado', tone: 'ok', icon: 'check-circle' }
    case 'declined':
      return { label: 'Rechazado', tone: 'alert', icon: 'x-circle' }
    case 'failed':
    case 'invalid':
      return { label: 'Falló', tone: 'alert', icon: 'x-circle' }
    case 'expired':
      return { label: 'Caducada', tone: 'idle', icon: 'clock' }
    case 'withdrawn':
    case 'interrupted':
    case 'abandoned':
      return { label: 'Cancelada', tone: 'idle', icon: 'skip' }
    default:
      return { label: 'Resuelta', tone: 'idle', icon: 'dot-fill' }
  }
}

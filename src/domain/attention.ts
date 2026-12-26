import type { IconName } from './icons'
import { dependabotText, isUrgentFinding, secretText, securityUrl, SEVERITY_LABELS, type SecurityFinding } from './health'
import { isReadyToShip } from './prs'
import { isFailing, type UiState } from './state'
import { daysSince } from './time'
import type { PullRequest, Repo, WorkflowRun } from './types'

export interface AttentionItem {
  id: string
  state: UiState
  icon: IconName
  repo: string
  title: string
  detail: string
  url: string
  at: string | null
  severity: number
  headSha?: string | null
  revision?: string
}

export const STALE_PR_DAYS = 7

interface AttentionInput {
  failingRepos: Repo[]
  reviewRequested: PullRequest[]
  myPrs: PullRequest[]
  securityFindings: SecurityFinding[]
  failingRuns?: readonly WorkflowRun[]
}

export function defaultBranchFailure(runs: readonly WorkflowRun[], repo: string, sha: string | null | undefined): WorkflowRun | undefined {
  return sha ? runs.find((r) => r.repo === repo && r.isDefaultBranch && r.sha === sha) : undefined
}

function prDetail(pr: PullRequest): string {
  return `${pr.title} #${pr.number}`
}

function securityId(repo: string): string {
  return `sec:${repo}`
}

// The title already names the worst finding, so the subject only adds what it leaves out.
function securityItem(finding: SecurityFinding): AttentionItem {
  const secrets = finding.secretAlerts > 0

  const title = secrets
    ? finding.secretAlerts === 1 ? 'Secreto expuesto' : secretText(finding)
    : `Alerta ${SEVERITY_LABELS[finding.topSeverity ?? 'HIGH']} de Dependabot`

  const rest = secrets ? (finding.dependabotTotal ? dependabotText(finding) : '') : finding.dependabotTotal > 1 ? `${finding.dependabotTotal} alertas abiertas en total` : ''

  return {
    id: securityId(finding.nameWithOwner),
    state: 'alert',
    icon: 'shield-warning',
    repo: finding.nameWithOwner,
    title,
    detail: rest || finding.nameWithOwner,
    url: securityUrl(finding),
    at: null,
    severity: 0.5,
    revision: `${finding.secretAlerts}:${finding.dependabotTotal}:${finding.topSeverity ?? ''}`,
  }
}

function myPrItem(pr: PullRequest, reference: number): AttentionItem | null {
  const base = { repo: pr.repo, detail: prDetail(pr), at: pr.updatedAt }

  if (isFailing(pr.ci)) {
    return { ...base, id: `prci:${pr.id}`, state: 'alert', icon: 'x-circle-fill', title: 'Fallan comprobaciones en tu PR', url: `${pr.url}/checks`, severity: 1.5 }
  }

  if (pr.reviewDecision === 'CHANGES_REQUESTED') {
    return { ...base, id: `cr:${pr.id}`, state: 'caution', icon: 'file-diff', title: 'Cambios solicitados', url: pr.url, severity: 2 }
  }

  if (isReadyToShip(pr)) {
    return { ...base, id: `ready:${pr.id}`, state: 'ok', icon: 'git-merge', title: 'Lista para fusionar', url: pr.url, severity: 2.5 }
  }

  const idle = daysSince(pr.updatedAt, reference)

  if (!pr.isDraft && idle > STALE_PR_DAYS) {
    return { ...base, id: `stale:${pr.id}`, state: 'idle', icon: 'clock', title: `Sin actividad desde hace ${Math.floor(idle)} días`, url: pr.url, severity: 3 }
  }

  return null
}

/** "Needs attention" ranking, in DESIGN.md › AttentionList severity order. */
export function buildAttention(input: AttentionInput, reference = Date.now()): AttentionItem[] {
  const items: AttentionItem[] = []

  for (const repo of input.failingRepos) {
    const run = defaultBranchFailure(input.failingRuns ?? [], repo.nameWithOwner, repo.defaultBranchSha)

    items.push({
      id: `ci:${repo.id}`,
      state: 'alert',
      icon: 'x-circle-fill',
      repo: repo.nameWithOwner,
      title: `CI fallando en ${repo.defaultBranch ?? 'la rama principal'}`,
      detail: run ? `${run.name} #${run.runNumber} · ${run.title}` : repo.nameWithOwner,
      url: run?.url ?? `${repo.url}/actions`,
      // The last push may predate or postdate the failing run, so no time is shown.
      at: null,
      severity: 0,
      headSha: repo.defaultBranchSha,
    })
  }

  for (const finding of input.securityFindings) {
    if (isUrgentFinding(finding)) items.push(securityItem(finding))
  }

  for (const pr of input.reviewRequested) {
    items.push({
      id: `rr:${pr.id}`,
      state: 'caution',
      icon: 'eye',
      repo: pr.repo,
      title: 'Revisión pendiente',
      detail: prDetail(pr),
      url: pr.url,
      at: pr.updatedAt,
      severity: 1,
    })
  }

  for (const pr of input.myPrs) {
    const item = myPrItem(pr, reference)

    if (item) items.push(item)
  }

  return items.sort((a, b) => a.severity - b.severity || (b.at ?? '').localeCompare(a.at ?? ''))
}

export function attentionCounterState(items: AttentionItem[]): UiState | undefined {
  return items.some((i) => i.state === 'alert') ? 'alert' : items[0]?.state
}

/** Why an empty attention list is empty; only `clear` may claim that nothing is wrong. */
export type ClearAttention = 'stale' | 'incomplete' | 'checking' | 'snoozed' | 'clear'

interface ClearAttentionInput {
  syncFailed: boolean
  incomplete: boolean
  securityFailed: boolean
  securityLoaded: boolean
  snoozed: number
}

export function clearAttention(input: ClearAttentionInput): ClearAttention {
  if (input.syncFailed) return 'stale'

  if (input.incomplete || input.securityFailed) return 'incomplete'

  if (!input.securityLoaded) return 'checking'

  return input.snoozed ? 'snoozed' : 'clear'
}

export interface SnoozedAttention {
  active: AttentionItem[]
  snoozed: number
}

// CI and security items have no time, so the branch head or the alert counts stand in for "something changed".
export function snoozeKey(item: AttentionItem): string {
  return `${item.id}@${item.headSha ?? item.revision ?? item.at ?? ''}`
}

export function applySnoozes(items: AttentionItem[], keys: readonly string[]): SnoozedAttention {
  const set = new Set(keys)
  const active = items.filter((i) => !set.has(snoozeKey(i)))

  return { active, snoozed: items.length - active.length }
}

/** Security snoozes of `unknownRepos` survive: GitHub did not say whether their alerts are still open. */
export function liveSnoozes(items: AttentionItem[], keys: readonly string[], unknownRepos: readonly string[] = []): string[] {
  const current = new Set(items.map(snoozeKey))
  const unknown = unknownRepos.map((repo) => `${securityId(repo)}@`)

  return keys.filter((k) => current.has(k) || unknown.some((prefix) => k.startsWith(prefix)))
}

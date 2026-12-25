import type { StateMeta } from './state'
import { daysSince, relativeTime } from './time'
import { ALERT_SEVERITIES, type AlertSeverity, type Repo, type RepoInsight } from './types'

export const ABANDONED_DAYS = 180

export const SECRET_ALERTS_PAGE = 100

export interface BranchRuleset {
  enforcement: string
  target: string | null
  include: string[]
  exclude: string[]
}

// GitHub ruleset patterns follow fnmatch: `*` and `?` stop at `/`, `**` crosses it. Bracket classes stay literal, so they can only under-report protection.
function globToRegExp(pattern: string): RegExp {
  const source = pattern
    .split('**')
    .map((part) => part.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '[^/]*').replace(/\?/g, '[^/]'))
    .join('.*')

  return new RegExp(`^${source}$`)
}

function matchesBranch(patterns: string[], branch: string): boolean {
  const ref = `refs/heads/${branch}`

  return patterns.some((p) => p === '~ALL' || p === '~DEFAULT_BRANCH' || globToRegExp(p).test(ref))
}

export function rulesetProtects(ruleset: BranchRuleset, defaultBranch: string): boolean {
  return ruleset.enforcement === 'ACTIVE'
    && ruleset.target === 'BRANCH'
    && matchesBranch(ruleset.include, defaultBranch)
    && !matchesBranch(ruleset.exclude, defaultBranch)
}

const CHECKLIST_IDS = ['readme', 'license', 'description', 'topics', 'workflows', 'protection'] as const

export type ChecklistId = (typeof CHECKLIST_IDS)[number]

const CHECKLIST_LABELS: Record<ChecklistId, string> = {
  readme: 'README',
  license: 'Licencia',
  description: 'Descripción',
  topics: 'Topics',
  workflows: 'Workflow de CI',
  protection: 'Rama principal protegida',
}

export interface ChecklistItem {
  id: ChecklistId
  label: string
  ok: boolean | null
}

export interface ChecklistScore {
  passed: number
  total: number
}

export function healthChecklist(repo: Pick<Repo, 'description'>, insight: RepoInsight): ChecklistItem[] {
  const values: Record<ChecklistId, boolean | null> = {
    readme: insight.hasReadme,
    license: insight.hasLicense,
    description: !!repo.description?.trim(),
    topics: insight.hasTopics,
    workflows: insight.hasWorkflows,
    protection: insight.branchProtection,
  }

  return CHECKLIST_IDS.map((id) => ({ id, label: CHECKLIST_LABELS[id], ok: values[id] }))
}

const ESSENTIAL_CHECKS: readonly ChecklistId[] = ['workflows', 'protection']

// Hygiene gaps never ask anything of the user right now, so every row stays unlit; the icon alone marks essential gaps.
export function checklistMeta(items: ChecklistItem[]): StateMeta {
  const missing = items.filter((item) => item.ok === false)

  if (!missing.length) return { state: 'idle', icon: 'check-circle', label: 'Requisitos completos' }

  if (missing.some((item) => ESSENTIAL_CHECKS.includes(item.id))) return { state: 'idle', icon: 'alert', label: 'Falta CI o protección de rama' }

  return { state: 'idle', icon: 'dot', label: 'Requisitos incompletos' }
}

export function checklistScore(items: ChecklistItem[]): ChecklistScore {
  const known = items.filter((item) => item.ok !== null)

  return { passed: known.filter((item) => item.ok).length, total: known.length }
}

export function abandonedRepos(repos: Repo[], viewerLogin: string, now = Date.now()): Repo[] {
  return repos
    .filter((r) => !r.isArchived && !r.isFork && r.owner === viewerLogin && (!r.pushedAt || daysSince(r.pushedAt, now) > ABANDONED_DAYS))
    .sort((a, b) => (a.pushedAt ?? '').localeCompare(b.pushedAt ?? ''))
}

export interface SecurityFinding {
  nameWithOwner: string
  dependabotTotal: number
  topSeverity: AlertSeverity | null
  secretAlerts: number
}

function severityRank(finding: SecurityFinding): number {
  if (finding.secretAlerts) return -1

  return finding.topSeverity ? ALERT_SEVERITIES.indexOf(finding.topSeverity) : ALERT_SEVERITIES.length
}

export function securityFindings(insights: RepoInsight[]): SecurityFinding[] {
  return insights
    .flatMap((insight): SecurityFinding[] => {
      const counts = insight.dependabot?.bySeverity
      const dependabotTotal = insight.dependabot?.total ?? 0
      const secretAlerts = insight.secretAlerts ?? 0

      if (!dependabotTotal && !secretAlerts) return []

      return [{
        nameWithOwner: insight.nameWithOwner,
        dependabotTotal,
        topSeverity: ALERT_SEVERITIES.find((s) => counts && counts[s] > 0) ?? null,
        secretAlerts,
      }]
    })
    .sort((a, b) => severityRank(a) - severityRank(b) || b.secretAlerts + b.dependabotTotal - (a.secretAlerts + a.dependabotTotal))
}

/** Repos whose Dependabot alerts are unknown: GitHub hid them, or left the repo out of a partial response. */
export function unreadableSecurityRepos(repos: Repo[], insights: RepoInsight[]): Repo[] {
  const readable = new Set(insights.flatMap((insight) => (insight.dependabot ? [insight.nameWithOwner] : [])))

  return repos.filter((r) => !r.isArchived && !readable.has(r.nameWithOwner))
}

export function isAlertSeverity(value: string): value is AlertSeverity {
  return ALERT_SEVERITIES.some((severity) => severity === value)
}

export interface RepoChecklist {
  repo: Repo
  items: ChecklistItem[]
  missing: string[]
  score: ChecklistScore
}

function ratio(score: ChecklistScore): number {
  return score.total ? score.passed / score.total : 1
}

export function repoChecklists(repos: Repo[], insights: RepoInsight[]): RepoChecklist[] {
  const byName = new Map(insights.map((insight) => [insight.nameWithOwner, insight]))

  return repos
    .flatMap((repo): RepoChecklist[] => {
      const insight = byName.get(repo.nameWithOwner)

      if (!insight || repo.isArchived || repo.isFork) return []
      const items = healthChecklist(repo, insight)

      return [{ repo, items, missing: items.filter((item) => item.ok === false).map((item) => item.label), score: checklistScore(items) }]
    })
    .sort((a, b) => ratio(a.score) - ratio(b.score) || a.repo.nameWithOwner.localeCompare(b.repo.nameWithOwner))
}

export const SEVERITY_LABELS: Record<AlertSeverity, string> = { CRITICAL: 'crítica', HIGH: 'alta', MODERATE: 'media', LOW: 'baja' }

export function secretText(finding: SecurityFinding): string {
  const count = finding.secretAlerts >= SECRET_ALERTS_PAGE ? `${SECRET_ALERTS_PAGE}+` : String(finding.secretAlerts)

  return `${count} ${finding.secretAlerts === 1 ? 'secreto expuesto' : 'secretos expuestos'}`
}

export function dependabotText(finding: SecurityFinding): string {
  const label = finding.topSeverity ? SEVERITY_LABELS[finding.topSeverity] : null

  if (finding.dependabotTotal === 1) return label ? `1 alerta ${label} de Dependabot` : '1 alerta de Dependabot'

  return `${finding.dependabotTotal} alertas de Dependabot${label ? `, la más grave ${label}` : ''}`
}

export function securityText(finding: SecurityFinding): string {
  const parts: string[] = []

  if (finding.secretAlerts) parts.push(secretText(finding))

  if (finding.dependabotTotal) parts.push(dependabotText(finding))

  return parts.join(' · ')
}

export function isUrgentFinding(finding: SecurityFinding): boolean {
  return finding.secretAlerts > 0 || finding.topSeverity === 'CRITICAL' || finding.topSeverity === 'HIGH'
}

export function securityUrl(finding: SecurityFinding): string {
  return `https://github.com/${finding.nameWithOwner}/security/${finding.secretAlerts ? 'secret-scanning' : 'dependabot'}`
}

export function newlyUrgentFindings(prev: SecurityFinding[], next: SecurityFinding[]): SecurityFinding[] {
  const before = new Set(prev.flatMap((f) => (isUrgentFinding(f) ? [f.nameWithOwner] : [])))

  return next.filter((f) => isUrgentFinding(f) && !before.has(f.nameWithOwner))
}

export function securityMeta(finding: SecurityFinding): StateMeta {
  return isUrgentFinding(finding) ? { state: 'alert', icon: 'shield-warning', label: 'Alerta de seguridad urgente' } : { state: 'caution', icon: 'shield', label: 'Alerta de seguridad' }
}

export function abandonedText(repo: Repo, now = Date.now()): string {
  const pushed = repo.pushedAt ? `Último push ${relativeTime(repo.pushedAt, now)}` : 'Sin pushes'

  const open = [
    repo.openIssues ? `${repo.openIssues} ${repo.openIssues === 1 ? 'issue' : 'issues'}` : '',
    repo.openPrs ? `${repo.openPrs} ${repo.openPrs === 1 ? 'PR' : 'PRs'}` : '',
  ].filter(Boolean)

  return open.length ? `${pushed} · ${open.join(' y ')} ${repo.openIssues + repo.openPrs === 1 ? 'abierto' : 'abiertos'}` : pushed
}

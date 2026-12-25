import { describe, expect, it } from 'vitest'
import { abandonedRepos, abandonedText, checklistMeta, checklistScore, healthChecklist, newlyUrgentFindings, repoChecklists, rulesetProtects, securityFindings, securityMeta, securityText, unreadableSecurityRepos, type ChecklistId, type ChecklistItem, type SecurityFinding } from './health'
import type { AlertSeverity, Repo, RepoInsight } from './types'

const NOW = Date.parse('2026-12-01T00:00:00Z')

const repo = (overrides: Partial<Repo> = {}): Repo => ({
  id: 'r', name: 'r', owner: 'me', nameWithOwner: 'me/r', url: '', description: 'desc', isPrivate: false, isArchived: false,
  isFork: false, pushedAt: '2026-11-20T00:00:00Z', stargazerCount: 0, language: null, defaultBranch: 'main', defaultBranchSha: null,
  ci: null, openPrs: 0, openIssues: 0, ...overrides,
})

const insight = (overrides: Partial<RepoInsight> = {}): RepoInsight => ({
  nameWithOwner: 'me/r', hasReadme: true, hasLicense: true, hasTopics: true, hasWorkflows: true, branchProtection: true,
  dependabot: { total: 0, bySeverity: { CRITICAL: 0, HIGH: 0, MODERATE: 0, LOW: 0 } }, secretAlerts: 0, ...overrides,
})

describe('healthChecklist', () => {
  it('scores only the signals GitHub let the viewer read', () => {
    const items = healthChecklist(repo({ description: null }), insight({ hasLicense: false, branchProtection: null }))

    expect(items.find((i) => i.id === 'description')?.ok).toBe(false)
    expect(items.find((i) => i.id === 'protection')?.ok).toBeNull()
    expect(checklistScore(items)).toEqual({ passed: 3, total: 5 })
  })

  it('treats a blank description as missing', () => {
    expect(healthChecklist(repo({ description: '  ' }), insight()).find((i) => i.id === 'description')?.ok).toBe(false)
  })
})

describe('unreadableSecurityRepos', () => {
  it('counts hidden alerts and repos missing from the response, but not archived ones', () => {
    const repos = ['ok', 'hidden', 'missing', 'old'].map((name) => repo({ id: name, nameWithOwner: `me/${name}`, isArchived: name === 'old' }))
    const insights = [insight({ nameWithOwner: 'me/ok' }), insight({ nameWithOwner: 'me/hidden', dependabot: null })]

    expect(unreadableSecurityRepos(repos, insights).map((r) => r.id)).toEqual(['hidden', 'missing'])
  })
})

describe('abandonedRepos', () => {
  it('lists the viewer’s own active repos without a push in six months, oldest first', () => {
    const old = repo({ id: 'old', pushedAt: '2025-01-01T00:00:00Z' })
    const older = repo({ id: 'older', pushedAt: null })

    const repos = [
      repo({ id: 'fresh' }),
      old,
      older,
      repo({ id: 'archived', pushedAt: '2025-01-01T00:00:00Z', isArchived: true }),
      repo({ id: 'fork', pushedAt: '2025-01-01T00:00:00Z', isFork: true }),
      repo({ id: 'org', pushedAt: '2025-01-01T00:00:00Z', owner: 'acme' }),
    ]

    expect(abandonedRepos(repos, 'me', NOW).map((r) => r.id)).toEqual(['older', 'old'])
  })
})

describe('securityFindings', () => {
  it('keeps repos with open alerts, ranking critical severity and leaked secrets first', () => {
    const findings = securityFindings([
      insight({ nameWithOwner: 'a/low', dependabot: { total: 5, bySeverity: { CRITICAL: 0, HIGH: 0, MODERATE: 0, LOW: 5 } } }),
      insight({ nameWithOwner: 'a/clean' }),
      insight({ nameWithOwner: 'a/unknown', dependabot: null, secretAlerts: null }),
      insight({ nameWithOwner: 'a/secret', secretAlerts: 1 }),
      insight({ nameWithOwner: 'a/critical', dependabot: { total: 3, bySeverity: { CRITICAL: 1, HIGH: 2, MODERATE: 0, LOW: 0 } } }),
    ])

    expect(findings.map((f) => f.nameWithOwner)).toEqual(['a/secret', 'a/critical', 'a/low'])
    expect(findings[1]).toMatchObject({ dependabotTotal: 3, topSeverity: 'CRITICAL' })
  })

  it('counts every open Dependabot alert, not only the loaded page', () => {
    const [finding] = securityFindings([insight({ dependabot: { total: 140, bySeverity: { CRITICAL: 0, HIGH: 0, MODERATE: 100, LOW: 0 } } })])

    expect(finding.dependabotTotal).toBe(140)
  })
})

describe('repoChecklists', () => {
  it('pairs active own-source repos with their insight, weakest first', () => {
    const repos = [
      repo({ id: 'good', nameWithOwner: 'me/good' }),
      repo({ id: 'bad', nameWithOwner: 'me/bad', description: null }),
      repo({ id: 'fork', nameWithOwner: 'me/fork', isFork: true }),
      repo({ id: 'none', nameWithOwner: 'me/none' }),
    ]

    const insights = [insight({ nameWithOwner: 'me/good' }), insight({ nameWithOwner: 'me/bad', hasLicense: false }), insight({ nameWithOwner: 'me/fork' })]

    const result = repoChecklists(repos, insights)

    expect(result.map((r) => r.repo.id)).toEqual(['bad', 'good'])
    expect(result[0].missing).toEqual(['Licencia', 'Descripción'])
    expect(result[0].score).toEqual({ passed: 4, total: 6 })
  })
})

describe('security labels', () => {
  const finding = (overrides: Partial<SecurityFinding>): SecurityFinding => ({ nameWithOwner: 'a/b', dependabotTotal: 0, topSeverity: null, secretAlerts: 0, ...overrides })

  it('summarises alerts with the worst severity', () => {
    expect(securityText(finding({ dependabotTotal: 3, topSeverity: 'HIGH', secretAlerts: 1 }))).toBe('1 secreto expuesto · 3 alertas de Dependabot, la más grave alta')
    expect(securityText(finding({ dependabotTotal: 1, topSeverity: 'LOW' }))).toBe('1 alerta baja de Dependabot')
  })

  it('marks a full page of secret alerts as a lower bound', () => {
    expect(securityText(finding({ secretAlerts: 100 }))).toBe('100+ secretos expuestos')
  })

  it('treats leaked secrets and critical or high alerts as urgent', () => {
    expect(securityMeta(finding({ secretAlerts: 1 })).state).toBe('alert')
    expect(securityMeta(finding({ dependabotTotal: 1, topSeverity: 'HIGH' })).state).toBe('alert')
    expect(securityMeta(finding({ dependabotTotal: 1, topSeverity: 'MODERATE' })).state).toBe('caution')
  })
})

describe('abandonedText', () => {
  it('states the last push and any open work', () => {
    expect(abandonedText(repo({ pushedAt: '2026-01-01T00:00:00Z', openIssues: 3, openPrs: 1 }), NOW)).toBe('Último push hace 11 meses · 3 issues y 1 PR abiertos')
    expect(abandonedText(repo({ pushedAt: null }), NOW)).toBe('Sin pushes')
  })
})

describe('rulesetProtects', () => {
  const ruleset = { enforcement: 'ACTIVE', target: 'BRANCH', include: ['~DEFAULT_BRANCH'], exclude: [] }

  it('accepts active branch rulesets that cover the default branch', () => {
    expect(rulesetProtects(ruleset, 'main')).toBe(true)
    expect(rulesetProtects({ ...ruleset, include: ['~ALL'] }, 'main')).toBe(true)
    expect(rulesetProtects({ ...ruleset, include: ['refs/heads/main'] }, 'main')).toBe(true)
  })

  it('ignores disabled, evaluate-only, tag and non-matching rulesets', () => {
    expect(rulesetProtects({ ...ruleset, enforcement: 'DISABLED' }, 'main')).toBe(false)
    expect(rulesetProtects({ ...ruleset, enforcement: 'EVALUATE' }, 'main')).toBe(false)
    expect(rulesetProtects({ ...ruleset, target: 'TAG' }, 'main')).toBe(false)
    expect(rulesetProtects({ ...ruleset, include: ['refs/heads/release'] }, 'main')).toBe(false)
    expect(rulesetProtects({ ...ruleset, include: ['~ALL'], exclude: ['refs/heads/main'] }, 'main')).toBe(false)
  })

  it('expands fnmatch wildcards, where only ** crosses a slash', () => {
    expect(rulesetProtects({ ...ruleset, include: ['refs/heads/ma*'] }, 'main')).toBe(true)
    expect(rulesetProtects({ ...ruleset, include: ['refs/heads/*'] }, 'release/1.0')).toBe(false)
    expect(rulesetProtects({ ...ruleset, include: ['refs/heads/**'] }, 'release/1.0')).toBe(true)
    expect(rulesetProtects({ ...ruleset, include: ['refs/heads/*'], exclude: ['refs/heads/m?in'] }, 'main')).toBe(false)
  })
})

describe('newlyUrgentFindings', () => {
  const finding = (name: string, topSeverity: AlertSeverity | null, secretAlerts = 0): SecurityFinding => ({ nameWithOwner: name, dependabotTotal: topSeverity ? 1 : 0, topSeverity, secretAlerts })

  it('returns findings that just turned urgent and skips ones already urgent or minor', () => {
    const prev = [finding('o/a', 'HIGH'), finding('o/b', 'LOW')]
    const next = [finding('o/a', 'CRITICAL'), finding('o/b', 'HIGH'), finding('o/c', null, 1), finding('o/d', 'MODERATE')]

    expect(newlyUrgentFindings(prev, next).map((f) => f.nameWithOwner)).toEqual(['o/b', 'o/c'])
  })
})

describe('checklistMeta', () => {
  const items = (missing: ChecklistId[]): ChecklistItem[] =>
    (['readme', 'topics', 'workflows', 'protection'] as const).map((id) => ({ id, label: id, ok: !missing.includes(id) }))

  it('keeps every row unlit and marks only essential gaps with the alert icon', () => {
    expect(checklistMeta(items([]))).toMatchObject({ state: 'idle', icon: 'check-circle' })
    expect(checklistMeta(items(['topics']))).toMatchObject({ state: 'idle', icon: 'dot' })
    expect(checklistMeta(items(['topics', 'protection']))).toMatchObject({ state: 'idle', icon: 'alert' })
  })
})

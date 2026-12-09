import type { UiState } from './state'
import type { Issue, PullRequest, Repo } from './types'

export interface Dial {
  id: 'ci' | 'reviews' | 'prs' | 'issues'
  value: number | null
  /** Arc proportion in [0, 1], or null when the total has no scope to measure against. */
  fill: number | null
  title: string
  caption: string
  label: string
  state?: UiState
  to?: string
  lead: boolean
}

interface DialInput {
  repoCount: number
  failingRepos: Repo[]
  reviewRequested: PullRequest[]
  reviewsIncomplete?: boolean
  personalPrsIncomplete?: boolean
  issuesIncomplete?: boolean
  personalPrCount: number
  assignedIssues: Issue[]
}

const plural = (n: number, one: string, many: string) => (n === 1 ? one : many)

function more(first: string, n: number): string {
  return n > 1 ? `${first} y ${n - 1} más` : first
}

/** The Overview totals strip (DESIGN.md › Totals): CI is the only total with a scope, so it is the only one with an arc. */
export function buildDials(input: DialInput): Dial[] {
  const ci = input.failingRepos.length
  const reviews = input.reviewRequested.length
  const prs = input.personalPrCount
  const issues = input.assignedIssues.length
  const failing = input.failingRepos[0]
  const review = input.reviewRequested[0]
  const lead = ci ? 'ci' : reviews ? 'reviews' : null

  const dials: Omit<Dial, 'lead'>[] = [
    {
      id: 'ci',
      value: ci,
      fill: input.repoCount ? ci / input.repoCount : 0,
      title: 'CI fallando',
      caption: failing ? more(`${failing.name} en ${failing.defaultBranch ?? 'la rama principal'}`, ci) : `De ${input.repoCount} repos visibles`,
      label: `${ci} ${plural(ci, 'repo con CI fallando', 'repos con CI fallando')}${failing ? `: ${more(failing.name, ci)}` : ''}`,
      state: 'alert',
    },
    {
      id: 'reviews',
      value: input.reviewsIncomplete ? null : reviews,
      fill: null,
      title: 'Revisiones',
      caption: input.reviewsIncomplete ? 'Consulta incompleta' : review ? more(`${review.repo.split('/')[1] ?? review.repo} #${review.number}`, reviews) : 'Nadie te espera',
      label: input.reviewsIncomplete
        ? 'Revisiones pendientes: consulta incompleta'
        : `${reviews} ${plural(reviews, 'revisión pendiente', 'revisiones pendientes')}${review ? `: ${more(`${review.repo} #${review.number}`, reviews)}` : ''}`,
      state: 'caution',
      to: '/pulls?tab=review',
    },
    {
      id: 'prs',
      value: input.personalPrsIncomplete ? null : prs,
      fill: null,
      title: 'Tus PRs',
      caption: input.personalPrsIncomplete ? 'Cobertura parcial' : 'Creados por ti o asignados',
      label: input.personalPrsIncomplete ? 'Tus PRs: cobertura parcial' : `${prs} ${plural(prs, 'PR tuyo o asignado', 'PRs tuyos o asignados')}`,
      to: '/pulls?tab=yours',
    },
    {
      id: 'issues',
      value: input.issuesIncomplete ? null : issues,
      fill: null,
      title: 'Issues',
      caption: input.issuesIncomplete ? 'Cobertura parcial' : 'Asignados a ti',
      label: input.issuesIncomplete ? 'Issues asignados: cobertura parcial' : `${issues} ${plural(issues, 'issue asignado', 'issues asignados')}`,
      to: '/issues?tab=assigned',
    },
  ]

  return dials.map((d) => ({ ...d, lead: d.id === lead }))
}

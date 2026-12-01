import type { UiState } from './state'
import type { Issue, PullRequest, Repo } from './types'

export interface Dial {
  id: 'ci' | 'reviews' | 'prs' | 'issues'
  value: number
  /** Arc proportion in [0, 1]. */
  fill: number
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
  openPrCount: number
  assignedIssues: Issue[]
}

const plural = (n: number, one: string, many: string) => (n === 1 ? one : many)

function more(first: string, n: number): string {
  return n > 1 ? `${first} y ${n - 1} más` : first
}

/** The Overview dial row (DESIGN.md › Dial): CI is the only dial with a scope, so it is the only partial arc. */
export function buildDials(input: DialInput): Dial[] {
  const ci = input.failingRepos.length
  const reviews = input.reviewRequested.length
  const prs = input.openPrCount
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
      caption: failing ? more(`${failing.name} en ${failing.defaultBranch ?? 'la rama principal'}`, ci) : `De ${input.repoCount} repos`,
      label: `${ci} ${plural(ci, 'repo con CI fallando', 'repos con CI fallando')}`,
      state: 'alert',
    },
    {
      id: 'reviews',
      value: reviews,
      fill: reviews ? 1 : 0,
      title: 'Revisiones',
      caption: review ? more(`${review.repo.split('/')[1] ?? review.repo} #${review.number}`, reviews) : 'Nadie te espera',
      label: `${reviews} ${plural(reviews, 'revisión pendiente', 'revisiones pendientes')}`,
      state: 'caution',
      to: '/pulls?tab=review',
    },
    {
      id: 'prs',
      value: prs,
      fill: prs ? 1 : 0,
      title: 'Tus PRs',
      caption: 'Abiertos o asignados',
      label: `${prs} ${plural(prs, 'PR tuyo o asignado', 'PRs tuyos o asignados')}`,
      to: '/pulls',
    },
    {
      id: 'issues',
      value: issues,
      fill: issues ? 1 : 0,
      title: 'Issues',
      caption: 'Asignados a ti',
      label: `${issues} ${plural(issues, 'issue asignado', 'issues asignados')}`,
      to: '/issues?tab=assigned',
    },
  ]

  return dials.map((d) => ({ ...d, lead: d.id === lead }))
}

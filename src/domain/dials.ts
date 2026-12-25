import type { Issue } from './types'

export interface Dial {
  id: 'prs' | 'issues'
  value: number | null
  title: string
  caption: string
  label: string
  to: string
}

interface DialInput {
  personalPrsIncomplete?: boolean
  issuesIncomplete?: boolean
  personalPrCount: number
  assignedIssues: Issue[]
}

const plural = (n: number, one: string, many: string) => (n === 1 ? one : many)

/** The Overview totals strip (DESIGN.md › Totals): only what the attention list above does not already count. */
export function buildDials(input: DialInput): Dial[] {
  const prs = input.personalPrCount
  const issues = input.assignedIssues.length

  return [
    {
      id: 'prs',
      value: input.personalPrsIncomplete ? null : prs,
      title: 'Tus PRs',
      caption: input.personalPrsIncomplete ? 'Cobertura parcial' : 'Creados por ti o asignados',
      label: input.personalPrsIncomplete ? 'Tus PRs: cobertura parcial' : `${prs} ${plural(prs, 'PR tuyo o asignado', 'PRs tuyos o asignados')}`,
      to: '/pulls?tab=yours',
    },
    {
      id: 'issues',
      value: input.issuesIncomplete ? null : issues,
      title: 'Issues',
      caption: input.issuesIncomplete ? 'Cobertura parcial' : 'Asignados a ti',
      label: input.issuesIncomplete ? 'Issues asignados: cobertura parcial' : `${issues} ${plural(issues, 'issue asignado', 'issues asignados')}`,
      to: '/issues?tab=assigned',
    },
  ]
}

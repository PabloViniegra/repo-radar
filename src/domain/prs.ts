import { isFailing } from './state'
import type { DashboardSnapshot, MergeStateStatus, PullRequest } from './types'

const KNOWN_BOT_LOGINS = new Set([
  'dependabot',
  'dependabot-preview',
  'renovate',
  'renovate-bot',
  'github-actions',
  'codecov',
  'snyk-bot',
  'greenkeeper',
  'mergify',
  'pre-commit-ci',
  'allcontributors',
  'imgbot',
  'sonarcloud',
])

export interface BotPartition<T> {
  human: T[]
  bots: T[]
}

export function isBotLogin(login: string | null | undefined): boolean {
  const normalized = login?.trim().toLowerCase()

  if (!normalized) return false

  return normalized.endsWith('[bot]') || KNOWN_BOT_LOGINS.has(normalized)
}

export function isBotPr(pr: Pick<PullRequest, 'author'>): boolean {
  return isBotLogin(pr.author?.login)
}

export function isReadyToShip(pr: Pick<PullRequest, 'state' | 'isDraft' | 'reviewDecision' | 'ci' | 'mergeState'>): boolean {
  return pr.state === 'OPEN' && !pr.isDraft && pr.reviewDecision === 'APPROVED' && pr.mergeState === 'CLEAN' && (pr.ci === 'SUCCESS' || pr.ci === null)
}

export const AUTO_MERGE_REQUIREMENTS =
  'Requiere «Allow auto-merge» en Settings › General del repositorio y un token con permiso de escritura en Pull requests y Contents.'

// GitHub only accepts auto-merge while protection still blocks the merge; a clean or unstable PR is rejected.
const AUTO_MERGE_STATES = new Set<MergeStateStatus>(['BLOCKED', 'BEHIND'])

// Auto-merge lets GitHub enforce branch protection and required checks instead of trusting cached state.
export function canEnableAutoMerge(pr: Pick<PullRequest, 'author' | 'state' | 'isDraft' | 'ci' | 'autoMerge' | 'mergeState'>): boolean {
  return isBotPr(pr) && pr.state === 'OPEN' && !pr.isDraft && !pr.autoMerge && !isFailing(pr.ci) && AUTO_MERGE_STATES.has(pr.mergeState)
}

type PrLists = Pick<DashboardSnapshot, 'reviewRequested' | 'myPrs' | 'assignedPrs'>

export function withAutoMerge<T extends PrLists>(snapshot: T, prId: string): T {
  const mark = (prs: PullRequest[]) => prs.map((p) => (p.id === prId ? { ...p, autoMerge: true } : p))

  return {
    ...snapshot,
    reviewRequested: snapshot.reviewRequested && mark(snapshot.reviewRequested),
    myPrs: mark(snapshot.myPrs),
    assignedPrs: mark(snapshot.assignedPrs),
  }
}

export function partitionBotPrs<T extends Pick<PullRequest, 'author'>>(prs: readonly T[]): BotPartition<T> {
  const human: T[] = []
  const bots: T[] = []

  for (const pr of prs) {
    if (isBotPr(pr)) bots.push(pr)
    else human.push(pr)
  }

  return { human, bots }
}

export function filterBotPrs<T extends Pick<PullRequest, 'author'>>(prs: readonly T[], showBotPrs: boolean): T[] {
  return showBotPrs ? [...prs] : prs.filter((pr) => !isBotPr(pr))
}

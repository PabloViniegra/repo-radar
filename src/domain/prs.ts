import type { PullRequest } from './types'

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

export function isReadyToShip(pr: Pick<PullRequest, 'state' | 'isDraft' | 'reviewDecision' | 'ci'>): boolean {
  return pr.state === 'OPEN' && !pr.isDraft && pr.reviewDecision === 'APPROVED' && (pr.ci === 'SUCCESS' || pr.ci === null)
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

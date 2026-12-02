import { isFailing } from './state'
import { isBotPr } from './prs'
import type { DashboardSnapshot, PullRequest, Repo } from './types'

export interface SyncSlice {
  repos: Repo[]
  reviewRequested: PullRequest[]
}

export interface SyncChanges {
  changedIds: Set<string>
  newlyFailing: Repo[]
  newReviews: PullRequest[]
}

export function diffSync(prev: SyncSlice, next: SyncSlice): SyncChanges {
  const changedIds = new Set<string>()
  const prevRepos = new Map(prev.repos.map((r) => [r.id, r]))
  const newlyFailing: Repo[] = []

  for (const r of next.repos) {
    const before = prevRepos.get(r.id)

    if (!before) continue

    if (before.ci !== r.ci || before.openPrs !== r.openPrs || before.openIssues !== r.openIssues) changedIds.add(r.id)

    if (!isFailing(before.ci) && isFailing(r.ci)) newlyFailing.push(r)
  }

  const prevReview = new Set(prev.reviewRequested.map((p) => p.id))
  const newReviews = next.reviewRequested.filter((p) => !prevReview.has(p.id))

  for (const p of newReviews) changedIds.add(p.id)

  return { changedIds, newlyFailing, newReviews }
}

interface VisitEventBase {
  id: string
  repo: string
  at: string
}

export type VisitEvent = VisitEventBase & (
  | { kind: 'ci-failed' | 'ci-recovered'; branch: string }
  | { kind: 'review'; number: number; title: string; bot: boolean }
)

interface BranchCi {
  id: string
  branch: string
  failing: boolean | null
}

export interface VisitChanges {
  ci: BranchCi[]
  reviewIds: string[] | null
  events: VisitEvent[]
}

const VISIT_EVENT_LIMIT = 30

function isBotReview(event: VisitEvent): boolean {
  return event.kind === 'review' && event.bot
}

function retainVisitEvents(events: VisitEvent[]): VisitEvent[] {
  const counts = { botReviews: 0, otherEvents: 0 }

  return events.filter((event) => {
    const group = isBotReview(event) ? 'botReviews' : 'otherEvents'

    counts[group] += 1

    return counts[group] <= VISIT_EVENT_LIMIT
  })
}

export function visibleVisitEvents(events: VisitEvent[], showBots: boolean): VisitEvent[] {
  return (showBots ? events : events.filter((event) => !isBotReview(event))).slice(0, VISIT_EVENT_LIMIT)
}

type VisitSnapshot = Pick<DashboardSnapshot, 'repos' | 'reviewRequested'>

export function collectVisitChanges(previous: VisitChanges | null, snapshot: VisitSnapshot, at: string): VisitChanges {
  const previousCi = new Map(previous?.ci.map((entry) => [entry.id, entry]))
  const { reviewRequested } = snapshot
  const ci: BranchCi[] = []
  const events: VisitEvent[] = []

  for (const repo of snapshot.repos) {
    const branch = repo.defaultBranch

    if (!branch) continue

    const before = previousCi.get(repo.id)
    const sameBranch = before?.branch === branch
    const failing = isFailing(repo.ci)

    if (!failing && repo.ci !== 'SUCCESS') {
      ci.push(sameBranch ? before : { id: repo.id, branch, failing: null })
      continue
    }

    ci.push({ id: repo.id, branch, failing })

    if (sameBranch && before.failing !== failing && (failing || before.failing === true)) {
      const kind = failing ? 'ci-failed' : 'ci-recovered'

      events.push({ id: `${kind}:${repo.id}:${at}`, kind, repo: repo.nameWithOwner, branch, at })
    }
  }

  if (previous?.reviewIds && reviewRequested) {
    const previousReviews = new Set(previous.reviewIds)

    for (const pr of reviewRequested) {
      if (previousReviews.has(pr.id)) continue

      events.push({ id: `review:${pr.id}:${at}`, kind: 'review', repo: pr.repo, number: pr.number, title: pr.title, bot: isBotPr(pr), at })
    }
  }

  return {
    ci,
    reviewIds: reviewRequested?.map((pr) => pr.id) ?? previous?.reviewIds ?? null,
    events: retainVisitEvents([...events, ...(previous?.events ?? [])]),
  }
}

export interface ChangeNotification {
  title: string
  body: string
}

const MAX_FAILING_NOTIFICATIONS = 3

export function changeNotifications(changes: SyncChanges): ChangeNotification[] {
  const failing = changes.newlyFailing
    .slice(0, MAX_FAILING_NOTIFICATIONS)
    .map((r) => ({ title: 'CI fallando', body: `${r.nameWithOwner} · ${r.defaultBranch ?? 'rama principal'}` }))

  const reviews = changes.newReviews

  if (reviews.length === 1) {
    const [pr] = reviews

    return [...failing, { title: 'Revisión pendiente', body: `${pr.repo} #${pr.number} · ${pr.title}` }]
  }

  if (reviews.length > 1) {
    return [...failing, { title: 'Revisión pendiente', body: `${reviews.length} pull requests nuevos esperan tu revisión` }]
  }

  return failing
}

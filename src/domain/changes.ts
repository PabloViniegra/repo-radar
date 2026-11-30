import { isFailing } from './state'
import type { PullRequest, Repo } from './types'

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

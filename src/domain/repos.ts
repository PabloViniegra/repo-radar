import { HEALTH_WEIGHT, type StateMeta } from './state'
import type { Repo } from './types'

export type RepoSort = 'health' | 'activity' | 'name'

interface VisibilityFilter {
  showArchived: boolean
  showForks: boolean
}

export function visibleRepos(repos: Repo[], filter: VisibilityFilter): Repo[] {
  return repos.filter((r) => (filter.showArchived || !r.isArchived) && (filter.showForks || !r.isFork))
}

function byPushedDesc(a: Repo, b: Repo): number {
  return (b.pushedAt ?? '').localeCompare(a.pushedAt ?? '')
}

export function sortRepos(list: Repo[], by: RepoSort, healthById: Map<string, StateMeta>): Repo[] {
  const copy = [...list]

  if (by === 'name') return copy.sort((a, b) => a.nameWithOwner.localeCompare(b.nameWithOwner))

  if (by === 'activity') return copy.sort(byPushedDesc)
  const weight = (r: Repo) => HEALTH_WEIGHT[healthById.get(r.id)?.state ?? 'open']

  return copy.sort((a, b) => weight(a) - weight(b) || byPushedDesc(a, b))
}

/** Repos whose workflow runs are fetched: pinned first, then the most recently pushed. */
export function actionsCandidates(repos: Repo[], pinned: string[], limit: number): Repo[] {
  const active = repos.filter((r) => !r.isArchived)
  const pinnedRepos = active.filter((r) => pinned.includes(r.nameWithOwner))
  const rest = active.filter((r) => !pinned.includes(r.nameWithOwner))

  return [...pinnedRepos, ...rest].slice(0, Math.max(limit, pinnedRepos.length))
}

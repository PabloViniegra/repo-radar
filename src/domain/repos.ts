import { HEALTH_WEIGHT, isFailing, type StateMeta } from './state'
import type { Repo } from './types'

export type RepoSort = 'health' | 'activity' | 'name'

const REPO_SCOPES = ['all', 'pinned', 'mine', 'failing'] as const

export type RepoScope = (typeof REPO_SCOPES)[number]

export function nextScope(scope: RepoScope): RepoScope {
  return REPO_SCOPES[(REPO_SCOPES.indexOf(scope) + 1) % REPO_SCOPES.length]
}

interface RepoQuery {
  scope: RepoScope
  text: string
  owner: string | undefined
  pinned: string[]
}

/** Text matches the visible `owner/name` only, so every hit is explainable from the row. */
export function filterRepos(repos: Repo[], { scope, text, owner, pinned }: RepoQuery): Repo[] {
  const q = text.trim().toLowerCase()

  return repos.filter(
    (r) =>
      (scope !== 'failing' || isFailing(r.ci)) &&
      (scope !== 'mine' || r.owner === owner) &&
      (scope !== 'pinned' || pinned.includes(r.nameWithOwner)) &&
      (!q || r.nameWithOwner.toLowerCase().includes(q)),
  )
}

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
  const weight = (r: Repo) => HEALTH_WEIGHT[healthById.get(r.id)?.state ?? 'ok']

  return copy.sort((a, b) => weight(a) - weight(b) || byPushedDesc(a, b))
}

/** Repos whose workflow runs are fetched: pinned first, then the most recently pushed. */
export function actionsCandidates<T extends Pick<Repo, 'nameWithOwner' | 'isArchived'>>(repos: T[], pinned: string[], limit: number): T[] {
  const active = repos.filter((r) => !r.isArchived)
  const pinnedRepos = active.filter((r) => pinned.includes(r.nameWithOwner))
  const rest = active.filter((r) => !pinned.includes(r.nameWithOwner))

  return [...pinnedRepos, ...rest].slice(0, Math.max(limit, pinnedRepos.length))
}

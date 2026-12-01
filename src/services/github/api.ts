import { GitHubError, graphql, mapLimit, post, rest } from './client'
import {
  REPO_IDS_QUERY,
  REPOS_QUERY,
  SEARCH_QUERY,
  type RawIssue,
  type RawPr,
  type RawRepo,
  type RawWorkflowRuns,
  type RepoIdsResponse,
  type ReposResponse,
  type SearchResponse,
} from './queries'
import type { RerunMode } from '@/domain/runs'
import type { DashboardSnapshot, Issue, PullRequest, RateLimit, Repo, Viewer, WorkflowRun } from '@/domain/types'

function isNode<T extends { id: string }>(n: T | Record<string, never> | null): n is T {
  return !!n && 'id' in n
}

function mapRepo(r: RawRepo): Repo {
  return {
    id: r.id,
    name: r.name,
    owner: r.owner.login,
    nameWithOwner: r.nameWithOwner,
    url: r.url,
    description: r.description,
    isPrivate: r.isPrivate,
    isArchived: r.isArchived,
    isFork: r.isFork,
    pushedAt: r.pushedAt,
    stargazerCount: r.stargazerCount,
    language: r.primaryLanguage,
    defaultBranch: r.defaultBranchRef?.name ?? null,
    ci: r.defaultBranchRef?.target?.statusCheckRollup?.state ?? null,
    openPrs: r.pullRequests.totalCount,
    openIssues: r.issues.totalCount,
  }
}

function mapPr(p: RawPr): PullRequest {
  return {
    id: p.id,
    number: p.number,
    title: p.title,
    url: p.url,
    isDraft: p.isDraft,
    state: p.state,
    createdAt: p.createdAt,
    updatedAt: p.updatedAt,
    repo: p.repository.nameWithOwner,
    author: p.author,
    labels: p.labels.nodes,
    reviewDecision: p.reviewDecision,
    ci: p.commits.nodes[0]?.commit.statusCheckRollup?.state ?? null,
    comments: p.comments.totalCount,
  }
}

function mapIssue(i: RawIssue): Issue {
  return {
    id: i.id,
    number: i.number,
    title: i.title,
    url: i.url,
    state: i.state,
    stateReason: i.stateReason,
    createdAt: i.createdAt,
    updatedAt: i.updatedAt,
    repo: i.repository.nameWithOwner,
    author: i.author,
    labels: i.labels.nodes,
    assignees: i.assignees.nodes,
    comments: i.comments.totalCount,
  }
}

export async function fetchViewer(token: string): Promise<Viewer> {
  const { data } = await rest<{ login: string; name: string | null; avatar_url: string }>(token, '/user')

  return { login: data.login, name: data.name, avatarUrl: data.avatar_url }
}

const REPO_BATCH = 25

async function fetchRepos(token: string, ids: string[]): Promise<RawRepo[]> {
  const batches: string[][] = []

  for (let i = 0; i < ids.length; i += REPO_BATCH) batches.push(ids.slice(i, i + REPO_BATCH))

  const results = await mapLimit(batches, 4, (batch) => graphql<ReposResponse>(token, REPOS_QUERY, { ids: batch }))

  return results.flatMap((r) => r.nodes.filter(isNode<RawRepo>))
}

export async function fetchDashboard(token: string, repoCount = 100): Promise<DashboardSnapshot> {
  const [{ viewer, repos }, d] = await Promise.all([
    graphql<RepoIdsResponse>(token, REPO_IDS_QUERY, { repoCount: Math.min(repoCount, 100) }).then(async (r) => ({
      viewer: r.viewer,
      repos: await fetchRepos(
        token,
        r.viewer.repositories.nodes.flatMap((n) => (n ? [n.id] : [])),
      ),
    })),
    graphql<SearchResponse>(token, SEARCH_QUERY),
  ])

  return {
    viewer: { login: viewer.login, name: viewer.name, avatarUrl: viewer.avatarUrl },
    repos: repos.map(mapRepo),
    reviewRequested: (d.reviewRequested?.nodes ?? []).filter(isNode<RawPr>).map(mapPr),
    myPrs: (d.myPrs?.nodes ?? []).filter(isNode<RawPr>).map(mapPr),
    assignedPrs: (d.assignedPrs?.nodes ?? []).filter(isNode<RawPr>).map(mapPr),
    assignedIssues: (d.assignedIssues?.nodes ?? []).filter(isNode<RawIssue>).map(mapIssue),
    myIssues: (d.myIssues?.nodes ?? []).filter(isNode<RawIssue>).map(mapIssue),
    repoIssues: (d.repoIssues?.nodes ?? []).filter(isNode<RawIssue>).map(mapIssue),
    rateLimit: d.rateLimit,
  }
}

/**
 * Actions has no GraphQL API, so we hit REST for the N most relevant repos
 * (pinned first, then most recently pushed). ~1 request per repo per sync.
 */
export async function fetchWorkflowRuns(
  token: string,
  repos: Repo[],
): Promise<{ runs: WorkflowRun[]; rateLimit: RateLimit | null }> {
  let rateLimit: RateLimit | null = null

  const perRepo = await mapLimit(repos, 5, async (repo) => {
    try {
      const res = await rest<RawWorkflowRuns>(
        token,
        `/repos/${repo.nameWithOwner}/actions/runs?per_page=15&exclude_pull_requests=false`,
      )

      if (res.rateLimit) rateLimit = res.rateLimit

      return res.data.workflow_runs.map<WorkflowRun>((r) => ({
        id: r.id,
        name: r.name ?? 'Workflow',
        title: r.display_title,
        runNumber: r.run_number,
        repo: r.repository.full_name,
        url: r.html_url,
        status: r.status,
        conclusion: r.conclusion,
        branch: r.head_branch ?? '',
        sha: r.head_sha,
        event: r.event,
        createdAt: r.created_at,
        updatedAt: r.updated_at,
        startedAt: r.run_started_at ?? null,
        isDefaultBranch: r.head_branch === repo.defaultBranch,
      }))
    } catch (err) {
      // A single repo without Actions access shouldn't break the sync,
      // but auth / rate-limit / offline errors must bubble up.
      if (err instanceof GitHubError && err.kind !== 'other') throw err

      return []
    }
  })

  return { runs: perRepo.flat(), rateLimit }
}

export async function rerunWorkflowRun(token: string, run: WorkflowRun, mode: RerunMode): Promise<void> {
  await post(token, `/repos/${run.repo}/actions/runs/${run.id}/${mode === 'failed' ? 'rerun-failed-jobs' : 'rerun'}`)
}

import { GitHubError, graphql, mapLimit, post, rest } from './client'
import {
  ENABLE_AUTO_MERGE_MUTATION,
  MERGE_METHOD_QUERY,
  PR_DETAIL_QUERY,
  REPO_IDS_QUERY,
  REPOS_QUERY,
  SEARCH_QUERY,
  type RawCheckAnnotation,
  type RawCheckContext,
  type RawIssue,
  type RawMergeMethodResponse,
  type RawPr,
  type RawPrDetailResponse,
  type RawRepo,
  type RawWorkflowJobsResponse,
  type RawWorkflowRun,
  type RawWorkflowRuns,
  type RepoIdsResponse,
  type ReposResponse,
  type SearchResponse,
} from './queries'
import { isJobFailing, safeExternalUrl, splitRepo } from '@/domain/peek'
import type { RerunMode, RunAttempt } from '@/domain/runs'
import type {
  DashboardSnapshot,
  DashboardCoverage,
  Issue,
  PrCheck,
  PullRequest,
  PullRequestDetail,
  RateLimit,
  Repo,
  Viewer,
  WorkflowAnnotation,
  WorkflowJob,
  WorkflowRun,
  WorkflowRunDetail,
} from '@/domain/types'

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
    defaultBranchSha: r.defaultBranchRef?.target?.oid ?? null,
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
    autoMerge: p.autoMergeRequest !== null,
    mergeState: p.mergeStateStatus,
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

async function fetchRepos(token: string, ids: string[], onPartialErrors: () => void): Promise<RawRepo[]> {
  const batches: string[][] = []

  for (let i = 0; i < ids.length; i += REPO_BATCH) batches.push(ids.slice(i, i + REPO_BATCH))

  const results = await mapLimit(batches, 4, (batch) => graphql<ReposResponse>(token, REPOS_QUERY, { ids: batch }, { onPartialErrors }))

  return results.flatMap((r) => r.nodes.filter(isNode<RawRepo>))
}

export async function fetchDashboard(token: string, repoCount = 100): Promise<DashboardSnapshot> {
  const searchErrors = new Set<string | number | undefined>()
  let repoError = false

  const [{ viewer, repos }, d] = await Promise.all([
    graphql<RepoIdsResponse>(token, REPO_IDS_QUERY, { repoCount: Math.min(repoCount, 100) }, {
      onPartialErrors: (errors) => {
        repoError = errors.some((error) => error.path?.[1] === 'repositories')
      },
    }).then(async (r) => ({
      viewer: r.viewer,
      repos: await fetchRepos(
        token,
        r.viewer.repositories.nodes.flatMap((n) => (n ? [n.id] : [])),
        () => {
          repoError = true
        },
      ),
    })),
    graphql<SearchResponse>(token, SEARCH_QUERY, {}, {
      onPartialErrors: (errors) => {
        for (const error of errors) searchErrors.add(error.path?.[0])
      },
    }),
  ])

  const coverage: DashboardCoverage = {}
  const repositoryPage = viewer.repositories

  if (repoError || repos.length < repositoryPage.nodes.length) coverage.repos = 'incomplete'
  else if (repositoryPage.pageInfo?.hasNextPage) coverage.repos = 'limited'

  const searches = ['reviewRequested', 'myPrs', 'assignedPrs', 'assignedIssues', 'myIssues', 'repoIssues'] as const

  for (const scope of searches) {
    const result = d[scope]

    if (!result?.nodes || result.nodes.includes(null) || searchErrors.has(scope)) coverage[scope] = 'incomplete'
    else if (result.pageInfo?.hasNextPage) coverage[scope] = 'limited'
  }

  return {
    viewer: { login: viewer.login, name: viewer.name, avatarUrl: viewer.avatarUrl },
    repos: repos.map(mapRepo),
    reviewRequested: d.reviewRequested?.nodes?.filter(isNode<RawPr>).map(mapPr) ?? null,
    coverage,
    fetchedAt: new Date().toISOString(),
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
export async function fetchWorkflowRuns(token: string, repos: Repo[]) {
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
        attempt: r.run_attempt ?? 1,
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
        hasOpenPr: !!r.pull_requests?.length,
      }))
    } catch (err) {
      // A single repo without Actions access shouldn't break the sync,
      // but auth / rate-limit / offline errors must bubble up.
      if (err instanceof GitHubError && err.kind !== 'other') throw err

      return null
    }
  })

  const checked = perRepo.filter((runs) => runs !== null)

  if (!checked.length && repos.length) {
    throw new GitHubError('other', 'No se pudieron consultar las ejecuciones de Actions de ningún repositorio seleccionado')
  }

  return { runs: checked.flat(), rateLimit, coverage: { checked: checked.length, total: repos.length }, fetchedAt: new Date().toISOString() }
}

export async function rerunWorkflowRun(token: string, run: WorkflowRun, mode: RerunMode): Promise<void> {
  await post(token, `/repos/${run.repo}/actions/runs/${run.id}/${mode === 'failed' ? 'rerun-failed-jobs' : 'rerun'}`)
}

// The repo's default merge method is used because GitHub rejects a method the repository disallows.
export async function enableAutoMerge(token: string, pr: PullRequest): Promise<void> {
  const { node } = await graphql<RawMergeMethodResponse>(token, MERGE_METHOD_QUERY, { id: pr.id })
  const method = node?.repository?.viewerDefaultMergeMethod

  if (!method) throw new GitHubError('other', 'No se pudo leer el método de merge del repositorio')

  await graphql<unknown>(token, ENABLE_AUTO_MERGE_MUTATION, { id: pr.id, method }, { strict: true })
}

export async function fetchWorkflowRunAttempt(token: string, run: WorkflowRun, attempt: number): Promise<RunAttempt> {
  const { data } = await rest<RawWorkflowRun>(token, `/repos/${run.repo}/actions/runs/${run.id}/attempts/${attempt}`)

  return {
    id: data.id,
    attempt: data.run_attempt ?? 0,
    sha: data.head_sha,
    status: data.status,
    conclusion: data.conclusion,
  }
}

function mapCheckContext(ctx: RawCheckContext): PrCheck {
  if (ctx.__typename === 'CheckRun') {
    return {
      id: ctx.id,
      name: ctx.name,
      status: ctx.status,
      conclusion: ctx.conclusion,
      url: safeExternalUrl(ctx.detailsUrl),
    }
  }

  const conclusion = ctx.state === 'PENDING' || ctx.state === 'EXPECTED' ? null : ctx.state

  return { id: ctx.id, name: ctx.context, status: ctx.state, conclusion, url: safeExternalUrl(ctx.targetUrl) }
}

export async function fetchPullRequestDetail(token: string, pr: PullRequest): Promise<PullRequestDetail> {
  const parts = splitRepo(pr.repo)

  if (!parts) throw new GitHubError('other', `Repositorio inválido: ${pr.repo}`)

  const data = await graphql<RawPrDetailResponse>(token, PR_DETAIL_QUERY, {
    owner: parts.owner,
    name: parts.name,
    number: pr.number,
  })

  const node = data.repository?.pullRequest

  if (!node) throw new GitHubError('other', `No se encontró el PR #${pr.number}.`)

  const contexts = node.commits.nodes[0]?.commit.statusCheckRollup?.contexts.nodes ?? []

  return {
    body: node.body,
    mergeable: node.mergeable,
    headRefName: node.headRefName,
    baseRefName: node.baseRefName,
    additions: node.additions,
    deletions: node.deletions,
    changedFiles: node.changedFiles,
    checks: contexts.filter((c): c is RawCheckContext => c !== null).map(mapCheckContext),
    files: (node.files?.nodes ?? []).filter((f): f is NonNullable<typeof f> => f !== null),
    comments: (node.comments?.nodes ?? [])
      .filter((c): c is NonNullable<typeof c> => c !== null)
      .map((c) => ({
        id: c.id,
        author: c.author?.login ?? 'ghost',
        body: c.body,
        createdAt: c.createdAt,
      })),
  }
}

export async function fetchWorkflowRunDetail(token: string, run: WorkflowRun): Promise<WorkflowRunDetail> {
  const detailPath = `/repos/${run.repo}/actions/runs/${run.id}/attempts/${run.attempt}`

  const { data } = await rest<RawWorkflowJobsResponse>(token, `${detailPath}/jobs?per_page=30`)

  const jobs: WorkflowJob[] = data.jobs.map((job) => ({
    id: job.id,
    name: job.name,
    url: safeExternalUrl(job.html_url) ?? run.url,
    status: job.status,
    conclusion: job.conclusion,
    startedAt: job.started_at,
    completedAt: job.completed_at,
    steps: (job.steps ?? []).map((s) => ({
      name: s.name,
      number: s.number,
      status: s.status,
      conclusion: s.conclusion,
    })),
  }))

  const failedJobs = jobs.filter(isJobFailing).slice(0, 3)

  const annotations = (
    await mapLimit(failedJobs, 3, async (job): Promise<WorkflowAnnotation[]> => {
      try {
        const res = await rest<RawCheckAnnotation[]>(token, `/repos/${run.repo}/check-runs/${job.id}/annotations?per_page=10`)

        return res.data.map((a) => ({
          jobName: job.name,
          path: a.path,
          startLine: a.start_line,
          level: a.annotation_level,
          message: a.message,
        }))
      } catch (err) {
        if (err instanceof GitHubError && err.kind !== 'other') throw err

        return []
      }
    })
  ).flat()

  return { jobs, annotations }
}

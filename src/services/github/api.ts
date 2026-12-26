import { GitHubError, graphql, mapLimit, post, rest } from './client'
import {
  ACTIVITY_SEARCH_QUERY,
  ARCHIVED_REPOS_QUERY,
  ASSIGNED_ISSUES_SEARCH_QUERY,
  ENABLE_AUTO_MERGE_MUTATION,
  MERGE_METHOD_QUERY,
  PERSONAL_PRS_SEARCH_QUERY,
  PR_DETAIL_QUERY,
  REPO_INDEX_QUERY,
  REPO_INSIGHTS_QUERY,
  REPOS_QUERY,
  REVIEW_SEARCH_QUERY,
  SECONDARY_ISSUES_SEARCH_QUERY,
  type ActivitySearchResponse,
  type AssignedIssuesSearchResponse,
  type PersonalPrsSearchResponse,
  type RawCheckAnnotation,
  type RawCheckContext,
  type RawIssue,
  type RawMergeMethodResponse,
  type RawPr,
  type RawPrDetailResponse,
  type RawRepo,
  type RawRepoInsight,
  type RawSecretAlert,
  type RawWorkflowJobsResponse,
  type RawWorkflowRun,
  type RawWorkflowRuns,
  type RepoIndexResponse,
  type NodesResponse,
  type ReviewSearchResponse,
  type SecondaryIssuesSearchResponse,
} from './queries'
import { isJobFailing, safeExternalUrl, splitRepo } from '@/domain/peek'
import { activitySearches } from '@/domain/activity'
import { isAlertSeverity, rulesetProtects, SECRET_ALERTS_PAGE } from '@/domain/health'
import { isPullRequestEvent, type RerunMode, type RunAttempt } from '@/domain/runs'
import type {
  ActivityReport,
  DashboardSnapshot,
  DashboardCoverage,
  DependabotAlerts,
  Issue,
  PrCheck,
  PullRequest,
  PullRequestDetail,
  RateLimit,
  Repo,
  RepoInsight,
  SeverityCounts,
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

/** Validates the token against `/user` and returns its classic scopes, if any. */
export async function verifyToken(token: string): Promise<string | null> {
  const { oauthScopes } = await rest<unknown>(token, '/user')

  return oauthScopes
}

// Repo cost is dominated by statusCheckRollup; small batches fired together beat few large ones.
const REPO_BATCH = 10
const REPO_BATCH_CONCURRENCY = 10
const WORKFLOW_RUNS_CONCURRENCY = 8
export const WORKFLOW_RUNS_PER_REPO = 30
const SECRET_SCAN_CONCURRENCY = 4

export interface FetchDashboardOptions {
  repoCount?: number
  onRepoCandidates?: (repos: Repo[]) => void
}

export interface SecondaryIssuesResult {
  myIssues: Issue[]
  repoIssues: Issue[]
  coverage: Pick<DashboardCoverage, 'myIssues' | 'repoIssues'>
}

async function fetchRepoBatches<T extends { id: string }>(token: string, ids: string[], query: string, onPartialErrors: () => void): Promise<T[]> {
  if (!ids.length) return []
  const batches: string[][] = []

  for (let i = 0; i < ids.length; i += REPO_BATCH) batches.push(ids.slice(i, i + REPO_BATCH))

  const results = await mapLimit(batches, REPO_BATCH_CONCURRENCY, (batch) => graphql<NodesResponse<T>>(token, query, { ids: batch }, { onPartialErrors }))

  return results.flatMap((r) => r.nodes.filter(isNode<T>))
}

function recordSearchCoverage(
  coverage: DashboardCoverage,
  scope: keyof DashboardCoverage,
  result: { nodes: unknown[] | null; pageInfo?: { hasNextPage: boolean } } | null,
  hasError: boolean,
): void {
  if (!result?.nodes || result.nodes.includes(null) || hasError) coverage[scope] = 'incomplete'
  else if (result.pageInfo?.hasNextPage) coverage[scope] = 'limited'
}

export async function fetchDashboard(token: string, options: FetchDashboardOptions = {}): Promise<DashboardSnapshot> {
  const repoCount = Math.min(options.repoCount ?? 100, 100)
  const searchErrors = new Set<string | number | undefined>()
  let repoError = false

  const trackSearchErrors = (errors: readonly { path?: (string | number)[] }[]) => {
    for (const error of errors) searchErrors.add(error.path?.[0])
  }

  const [{ viewer, repos }, reviews, personalPrs, assignedIssues] = await Promise.all([
    graphql<RepoIndexResponse>(token, REPO_INDEX_QUERY, { repoCount }, {
      onPartialErrors: (errors) => {
        repoError = errors.some((error) => error.path?.[1] === 'repositories')
      },
    }).then(async (r) => {
      const indexNodes = r.viewer.repositories.nodes.filter((n): n is NonNullable<typeof n> => n !== null)
      const activeIds = indexNodes.filter((n) => !n.isArchived).map((n) => n.id)
      const archivedIds = indexNodes.filter((n) => n.isArchived).map((n) => n.id)

      const markRepoError = () => {
        repoError = true
      }

      const [active, archived] = await Promise.all([
        fetchRepoBatches<RawRepo>(token, activeIds, REPOS_QUERY, markRepoError),
        fetchRepoBatches<RawRepo>(token, archivedIds, ARCHIVED_REPOS_QUERY, markRepoError),
      ])

      const byId = new Map([...active, ...archived].map((node) => [node.id, node]))

      const ordered = indexNodes.flatMap((n) => {
        const repo = byId.get(n.id)

        return repo ? [mapRepo(repo)] : []
      })

      options.onRepoCandidates?.(ordered)

      return { viewer: r.viewer, repos: ordered }
    }),
    graphql<ReviewSearchResponse>(token, REVIEW_SEARCH_QUERY, {}, { onPartialErrors: trackSearchErrors }),
    graphql<PersonalPrsSearchResponse>(token, PERSONAL_PRS_SEARCH_QUERY, {}, { onPartialErrors: trackSearchErrors }),
    graphql<AssignedIssuesSearchResponse>(token, ASSIGNED_ISSUES_SEARCH_QUERY, {}, { onPartialErrors: trackSearchErrors }),
  ])

  const coverage: DashboardCoverage = {}
  const repositoryPage = viewer.repositories

  if (repoError || repos.length < repositoryPage.nodes.length) coverage.repos = 'incomplete'
  else if (repositoryPage.pageInfo?.hasNextPage) coverage.repos = 'limited'

  recordSearchCoverage(coverage, 'reviewRequested', reviews.reviewRequested, searchErrors.has('reviewRequested'))
  recordSearchCoverage(coverage, 'myPrs', personalPrs.myPrs, searchErrors.has('myPrs'))
  recordSearchCoverage(coverage, 'assignedPrs', personalPrs.assignedPrs, searchErrors.has('assignedPrs'))
  recordSearchCoverage(coverage, 'assignedIssues', assignedIssues.assignedIssues, searchErrors.has('assignedIssues'))

  return {
    viewer: { login: viewer.login, name: viewer.name, avatarUrl: viewer.avatarUrl },
    repos,
    reviewRequested: reviews.reviewRequested?.nodes?.filter(isNode<RawPr>).map(mapPr) ?? null,
    coverage,
    fetchedAt: new Date().toISOString(),
    myPrs: (personalPrs.myPrs?.nodes ?? []).filter(isNode<RawPr>).map(mapPr),
    assignedPrs: (personalPrs.assignedPrs?.nodes ?? []).filter(isNode<RawPr>).map(mapPr),
    assignedIssues: (assignedIssues.assignedIssues?.nodes ?? []).filter(isNode<RawIssue>).map(mapIssue),
    rateLimit: reviews.rateLimit,
  }
}

export async function fetchSecondaryIssues(token: string): Promise<SecondaryIssuesResult> {
  const searchErrors = new Set<string | number | undefined>()

  const data = await graphql<SecondaryIssuesSearchResponse>(token, SECONDARY_ISSUES_SEARCH_QUERY, {}, {
    onPartialErrors: (errors) => {
      for (const error of errors) searchErrors.add(error.path?.[0])
    },
  })

  const coverage: Pick<DashboardCoverage, 'myIssues' | 'repoIssues'> = {}

  recordSearchCoverage(coverage, 'myIssues', data.myIssues, searchErrors.has('myIssues'))
  recordSearchCoverage(coverage, 'repoIssues', data.repoIssues, searchErrors.has('repoIssues'))

  return {
    myIssues: (data.myIssues?.nodes ?? []).filter(isNode<RawIssue>).map(mapIssue),
    repoIssues: (data.repoIssues?.nodes ?? []).filter(isNode<RawIssue>).map(mapIssue),
    coverage,
  }
}

/**
 * Actions has no GraphQL API, so we hit REST for the N most relevant repos
 * (pinned first, then most recently pushed). ~1 request per repo per sync.
 */
export async function fetchWorkflowRuns(token: string, repos: Pick<Repo, 'nameWithOwner' | 'defaultBranch'>[]) {
  let rateLimit: RateLimit | null = null

  const perRepo = await mapLimit(repos, WORKFLOW_RUNS_CONCURRENCY, async (repo) => {
    try {
      const res = await rest<RawWorkflowRuns>(
        token,
        `/repos/${repo.nameWithOwner}/actions/runs?per_page=${WORKFLOW_RUNS_PER_REPO}&exclude_pull_requests=false`,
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
        // A fork's PR can come from a branch that is also called `main`.
        isDefaultBranch: r.head_branch === repo.defaultBranch && !isPullRequestEvent(r.event),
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

  const contexts = node.commits.nodes[0]?.commit.statusCheckRollup?.contexts

  return {
    body: node.body,
    mergeable: node.mergeable,
    headRefName: node.headRefName,
    baseRefName: node.baseRefName,
    additions: node.additions,
    deletions: node.deletions,
    changedFiles: node.changedFiles,
    checks: (contexts?.nodes ?? []).filter((c): c is RawCheckContext => c !== null).map(mapCheckContext),
    totalChecks: contexts?.totalCount ?? 0,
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

  const { data } = await rest<RawWorkflowJobsResponse>(token, `${detailPath}/jobs?per_page=100`)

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

  return { jobs, totalJobs: data.total_count, annotations }
}

function hasEntry(tree: RawRepoInsight['root'], pattern: RegExp): boolean {
  return !!tree?.entries?.some((entry) => pattern.test(entry.name))
}

function dependabotAlerts(alerts: RawRepoInsight['vulnerabilityAlerts']): DependabotAlerts | null {
  if (!alerts) return null
  const counts: SeverityCounts = { CRITICAL: 0, HIGH: 0, MODERATE: 0, LOW: 0 }

  for (const node of alerts.nodes ?? []) {
    const severity = node?.securityVulnerability?.severity

    if (severity && isAlertSeverity(severity)) counts[severity]++
  }

  return { total: alerts.totalCount, bySeverity: counts }
}

function branchProtected(r: RawRepoInsight): boolean {
  const branch = r.defaultBranchRef

  if (!branch) return false

  if (branch.branchProtectionRule) return true

  return (r.rulesets?.nodes ?? []).some((node) =>
    !!node && rulesetProtects({ enforcement: node.enforcement, target: node.target, include: node.conditions?.refName?.include ?? [], exclude: node.conditions?.refName?.exclude ?? [] }, branch.name),
  )
}

function mapRepoInsight(r: RawRepoInsight, secretAlerts: number | null): RepoInsight {
  return {
    nameWithOwner: r.nameWithOwner,
    hasReadme: hasEntry(r.root, /^readme(\.|$)/i),
    hasLicense: !!r.licenseInfo || hasEntry(r.root, /^(licen[cs]e|copying)(\.|$)/i),
    hasTopics: (r.repositoryTopics?.totalCount ?? 0) > 0,
    hasWorkflows: hasEntry(r.workflows, /\.ya?ml$/i),
    branchProtection: r.viewerCanAdminister ? branchProtected(r) : null,
    dependabot: dependabotAlerts(r.vulnerabilityAlerts),
    secretAlerts,
  }
}

// Secret scanning only runs on public repos without paid add-ons, and only admins may read it.
async function fetchSecretAlertCount(token: string, repo: RawRepoInsight): Promise<number | null> {
  if (repo.isPrivate || !repo.viewerCanAdminister) return null

  try {
    const { data } = await rest<RawSecretAlert[]>(token, `/repos/${repo.nameWithOwner}/secret-scanning/alerts?state=open&per_page=${SECRET_ALERTS_PAGE}`)

    return data.length
  } catch (err) {
    if (err instanceof GitHubError && err.kind !== 'other') throw err

    return null
  }
}

export async function fetchRepoInsights(token: string, repoIds: string[]): Promise<RepoInsight[]> {
  const nodes = await fetchRepoBatches<RawRepoInsight>(token, repoIds, REPO_INSIGHTS_QUERY, () => {})
  const secrets = await mapLimit(nodes, SECRET_SCAN_CONCURRENCY, (node) => fetchSecretAlertCount(token, node))

  return nodes.map((node, i) => mapRepoInsight(node, secrets[i]))
}

export async function fetchActivity(token: string, since: string): Promise<ActivityReport> {
  let incomplete = false

  const data = await graphql<ActivitySearchResponse>(token, ACTIVITY_SEARCH_QUERY, { ...activitySearches(since) }, {
    onPartialErrors: () => {
      incomplete = true
    },
  })

  return {
    merged: (data.merged?.nodes ?? []).filter(isNode<RawPr>).map(mapPr),
    opened: (data.opened?.nodes ?? []).filter(isNode<RawPr>).map(mapPr),
    closedIssues: (data.closedIssues?.nodes ?? []).filter(isNode<RawIssue>).map(mapIssue),
    totals: {
      merged: data.merged?.issueCount ?? 0,
      opened: data.opened?.issueCount ?? 0,
      closedIssues: data.closedIssues?.issueCount ?? 0,
    },
    incomplete: incomplete || !data.merged?.nodes || !data.opened?.nodes || !data.closedIssues?.nodes,
  }
}

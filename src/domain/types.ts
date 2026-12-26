/** Normalised domain models used by the UI (decoupled from GitHub's raw shapes). */

export type CiState = 'SUCCESS' | 'FAILURE' | 'ERROR' | 'PENDING' | 'EXPECTED' | null

export interface Actor {
  login: string
  avatarUrl: string
}

export interface Label {
  name: string
  color: string // hex without '#'
}

export interface Viewer extends Actor {
  name: string | null
}

export interface RepoLanguage {
  name: string
  color: string | null
}

export interface Repo {
  id: string
  name: string
  owner: string
  nameWithOwner: string
  url: string
  description: string | null
  isPrivate: boolean
  isArchived: boolean
  isFork: boolean
  pushedAt: string | null
  stargazerCount: number
  language: RepoLanguage | null
  defaultBranch: string | null
  defaultBranchSha: string | null
  ci: CiState
  openPrs: number
  openIssues: number
}

export type ReviewDecision = 'APPROVED' | 'CHANGES_REQUESTED' | 'REVIEW_REQUIRED' | null

export type MergeStateStatus = 'BEHIND' | 'BLOCKED' | 'CLEAN' | 'DIRTY' | 'DRAFT' | 'HAS_HOOKS' | 'UNKNOWN' | 'UNSTABLE'

export interface PullRequest {
  id: string
  number: number
  title: string
  url: string
  isDraft: boolean
  state: 'OPEN' | 'CLOSED' | 'MERGED'
  createdAt: string
  updatedAt: string
  repo: string
  author: Actor | null
  labels: Label[]
  reviewDecision: ReviewDecision
  ci: CiState
  comments: number
  autoMerge: boolean
  mergeState: MergeStateStatus
}

export interface Issue {
  id: string
  number: number
  title: string
  url: string
  state: 'OPEN' | 'CLOSED'
  stateReason: 'COMPLETED' | 'NOT_PLANNED' | 'REOPENED' | 'DUPLICATE' | null
  createdAt: string
  updatedAt: string
  repo: string
  author: Actor | null
  labels: Label[]
  assignees: Actor[]
  comments: number
}

export type RunStatus =
  | 'queued'
  | 'in_progress'
  | 'completed'
  | 'waiting'
  | 'requested'
  | 'pending'
  | 'action_required'

export interface WorkflowRun {
  id: number
  name: string
  title: string
  runNumber: number
  attempt: number
  repo: string
  url: string
  status: RunStatus
  conclusion: string | null
  branch: string
  sha: string
  event: string
  createdAt: string
  updatedAt: string
  startedAt: string | null
  isDefaultBranch: boolean
  hasOpenPr: boolean
}

export interface RateLimit {
  remaining: number
  limit: number
  resetAt: string
}

export type SyncErrorKind = 'auth' | 'rate-limit' | 'offline' | 'other'

export type SyncError =
  | { kind: 'rate-limit'; message: string; resetAt?: string }
  | { kind: Exclude<SyncErrorKind, 'rate-limit'>; message: string; resetAt?: never }

export type DashboardScope = 'repos' | 'reviewRequested' | 'myPrs' | 'assignedPrs' | 'assignedIssues' | 'myIssues' | 'repoIssues'

export type DashboardCoverage = Partial<Record<DashboardScope, 'incomplete' | 'limited'>>

export interface DashboardSnapshot {
  viewer: Viewer
  repos: Repo[]
  reviewRequested: PullRequest[] | null
  coverage?: DashboardCoverage
  fetchedAt?: string
  myPrs: PullRequest[]
  assignedPrs: PullRequest[]
  assignedIssues: Issue[]
  rateLimit: RateLimit | null
}

export type MergeableState = 'MERGEABLE' | 'CONFLICTING' | 'UNKNOWN'

export interface PrCheck {
  id: string
  name: string
  status: string
  conclusion: string | null
  url: string | null
}

export interface PrFile {
  path: string
  additions: number
  deletions: number
}

export interface PrComment {
  id: string
  author: string
  body: string
  createdAt: string
}

export interface PullRequestDetail {
  body: string
  mergeable: MergeableState
  headRefName: string
  baseRefName: string
  additions: number
  deletions: number
  changedFiles: number
  checks: PrCheck[]
  totalChecks: number
  files: PrFile[]
  comments: PrComment[]
}

export interface WorkflowStep {
  name: string
  number: number
  status: string
  conclusion: string | null
}

export interface WorkflowAnnotation {
  jobName: string
  path: string
  startLine: number
  level: string
  message: string
}

export interface WorkflowJob {
  id: number
  name: string
  url: string
  status: string
  conclusion: string | null
  startedAt: string | null
  completedAt: string | null
  steps: WorkflowStep[]
}

export interface SelectOption<T> {
  value: T
  label: string
}

export interface SegmentedOption<T> {
  id: T
  label: string
}

export interface WorkflowRunDetail {
  jobs: WorkflowJob[]
  totalJobs: number
  annotations: WorkflowAnnotation[]
}

export const ALERT_SEVERITIES = ['CRITICAL', 'HIGH', 'MODERATE', 'LOW'] as const

export type AlertSeverity = (typeof ALERT_SEVERITIES)[number]

export type SeverityCounts = Record<AlertSeverity, number>

/** `bySeverity` covers only the alerts GitHub returned in one page; `total` counts all open alerts. */
export interface DependabotAlerts {
  total: number
  bySeverity: SeverityCounts
}

/** `null` means GitHub did not let the viewer read that signal, not that it is absent. */
export interface RepoInsight {
  nameWithOwner: string
  hasReadme: boolean
  hasLicense: boolean
  hasTopics: boolean
  hasWorkflows: boolean
  branchProtection: boolean | null
  dependabot: DependabotAlerts | null
  secretAlerts: number | null
}

export interface ActivityTotals {
  merged: number
  opened: number
  closedIssues: number
}

export interface ActivityReport {
  merged: PullRequest[]
  opened: PullRequest[]
  closedIssues: Issue[]
  totals: ActivityTotals
  /** GitHub left out some results, so an empty list does not mean there was no activity. */
  incomplete: boolean
}

import type { RunStatus } from '@/domain/types'

/**
 * Repos and searches are fetched in separate, smaller queries: one query with 100 repos
 * plus every search exceeds GitHub's ~10s GraphQL timeout and fails with a 502 that has
 * no CORS headers. Cost is still a handful of points out of 5,000/hour.
 */

const REPO_FIELDS = /* GraphQL */ `
  fragment RepoFields on Repository {
    id
    name
    nameWithOwner
    url
    description
    isPrivate
    isArchived
    isFork
    pushedAt
    stargazerCount
    owner { login }
    primaryLanguage { name color }
    defaultBranchRef {
      name
      target { ... on Commit { statusCheckRollup { state } } }
    }
    pullRequests(states: OPEN) { totalCount }
    issues(states: OPEN) { totalCount }
  }
`

const PR_FIELDS = /* GraphQL */ `
  fragment PrFields on PullRequest {
    id
    number
    title
    url
    isDraft
    state
    createdAt
    updatedAt
    reviewDecision
    repository { nameWithOwner }
    author { login avatarUrl }
    labels(first: 6) { nodes { name color } }
    comments { totalCount }
    commits(last: 1) { nodes { commit { statusCheckRollup { state } } } }
  }
`

const ISSUE_FIELDS = /* GraphQL */ `
  fragment IssueFields on Issue {
    id
    number
    title
    url
    state
    stateReason
    createdAt
    updatedAt
    repository { nameWithOwner }
    author { login avatarUrl }
    labels(first: 6) { nodes { name color } }
    assignees(first: 3) { nodes { login avatarUrl } }
    comments { totalCount }
  }
`

export const REPO_IDS_QUERY = /* GraphQL */ `
  query RepoIds($repoCount: Int!) {
    viewer {
      login
      name
      avatarUrl
      repositories(
        first: $repoCount
        orderBy: { field: PUSHED_AT, direction: DESC }
        ownerAffiliations: [OWNER, COLLABORATOR, ORGANIZATION_MEMBER]
        affiliations: [OWNER, COLLABORATOR, ORGANIZATION_MEMBER]
      ) {
        nodes { id }
      }
    }
  }
`

export const REPOS_QUERY = /* GraphQL */ `
  query Repos($ids: [ID!]!) {
    nodes(ids: $ids) { ...RepoFields }
  }
  ${REPO_FIELDS}
`

export const SEARCH_QUERY = /* GraphQL */ `
  query Searches {
    reviewRequested: search(query: "is:pr is:open archived:false review-requested:@me", type: ISSUE, first: 50) {
      nodes { ...PrFields }
    }
    myPrs: search(query: "is:pr is:open archived:false author:@me", type: ISSUE, first: 50) {
      nodes { ...PrFields }
    }
    assignedPrs: search(query: "is:pr is:open archived:false assignee:@me", type: ISSUE, first: 50) {
      nodes { ...PrFields }
    }
    assignedIssues: search(query: "is:issue is:open archived:false assignee:@me", type: ISSUE, first: 50) {
      nodes { ...IssueFields }
    }
    myIssues: search(query: "is:issue is:open archived:false author:@me", type: ISSUE, first: 50) {
      nodes { ...IssueFields }
    }
    repoIssues: search(query: "is:issue is:open archived:false user:@me", type: ISSUE, first: 50) {
      nodes { ...IssueFields }
    }
    rateLimit { remaining limit resetAt }
  }
  ${PR_FIELDS}
  ${ISSUE_FIELDS}
`

/* ---------- Raw response shapes ---------- */

type Rollup = { state: 'SUCCESS' | 'FAILURE' | 'ERROR' | 'PENDING' | 'EXPECTED' } | null

type RawActor = { login: string; avatarUrl: string } | null

type RawLabels = { nodes: { name: string; color: string }[] }

export interface RawRepo {
  id: string
  name: string
  nameWithOwner: string
  url: string
  description: string | null
  isPrivate: boolean
  isArchived: boolean
  isFork: boolean
  pushedAt: string | null
  stargazerCount: number
  owner: { login: string }
  primaryLanguage: { name: string; color: string | null } | null
  defaultBranchRef: { name: string; target: { statusCheckRollup?: Rollup } | null } | null
  pullRequests: { totalCount: number }
  issues: { totalCount: number }
}

export interface RawPr {
  id: string
  number: number
  title: string
  url: string
  isDraft: boolean
  state: 'OPEN' | 'CLOSED' | 'MERGED'
  createdAt: string
  updatedAt: string
  reviewDecision: 'APPROVED' | 'CHANGES_REQUESTED' | 'REVIEW_REQUIRED' | null
  repository: { nameWithOwner: string }
  author: RawActor
  labels: RawLabels
  comments: { totalCount: number }
  commits: { nodes: { commit: { statusCheckRollup: Rollup } }[] }
}

export interface RawIssue {
  id: string
  number: number
  title: string
  url: string
  state: 'OPEN' | 'CLOSED'
  stateReason: 'COMPLETED' | 'NOT_PLANNED' | 'REOPENED' | 'DUPLICATE' | null
  createdAt: string
  updatedAt: string
  repository: { nameWithOwner: string }
  author: RawActor
  labels: RawLabels
  assignees: { nodes: { login: string; avatarUrl: string }[] }
  comments: { totalCount: number }
}

/** Search nodes can be empty objects when the type doesn't match the fragment. */
type SearchConn<T> = { nodes: (T | Record<string, never> | null)[] } | null

export interface RepoIdsResponse {
  viewer: {
    login: string
    name: string | null
    avatarUrl: string
    repositories: { nodes: ({ id: string } | null)[] }
  }
}

export interface ReposResponse {
  nodes: (RawRepo | Record<string, never> | null)[]
}

export interface SearchResponse {
  reviewRequested: SearchConn<RawPr>
  myPrs: SearchConn<RawPr>
  assignedPrs: SearchConn<RawPr>
  assignedIssues: SearchConn<RawIssue>
  myIssues: SearchConn<RawIssue>
  repoIssues: SearchConn<RawIssue>
  rateLimit: { remaining: number; limit: number; resetAt: string } | null
}

/* ---------- REST: Actions ---------- */

export interface RawWorkflowRun {
  id: number
  name: string | null
  display_title: string
  run_number: number
  html_url: string
  status: RunStatus
  conclusion: string | null
  head_branch: string | null
  head_sha: string
  event: string
  created_at: string
  updated_at: string
  run_started_at?: string
  repository: { full_name: string }
}

export interface RawWorkflowRuns {
  total_count: number
  workflow_runs: RawWorkflowRun[]
}

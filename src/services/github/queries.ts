import type { MergeStateStatus, RunStatus } from '@/domain/types'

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
      target { ... on Commit { oid statusCheckRollup { state } } }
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
    autoMergeRequest { enabledAt }
    mergeStateStatus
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
        pageInfo { hasNextPage }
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
      pageInfo { hasNextPage }
    }
    myPrs: search(query: "is:pr is:open archived:false author:@me", type: ISSUE, first: 50) {
      nodes { ...PrFields }
      pageInfo { hasNextPage }
    }
    assignedPrs: search(query: "is:pr is:open archived:false assignee:@me", type: ISSUE, first: 50) {
      nodes { ...PrFields }
      pageInfo { hasNextPage }
    }
    assignedIssues: search(query: "is:issue is:open archived:false assignee:@me", type: ISSUE, first: 50) {
      nodes { ...IssueFields }
      pageInfo { hasNextPage }
    }
    myIssues: search(query: "is:issue is:open archived:false author:@me", type: ISSUE, first: 50) {
      nodes { ...IssueFields }
      pageInfo { hasNextPage }
    }
    repoIssues: search(query: "is:issue is:open archived:false user:@me", type: ISSUE, first: 50) {
      nodes { ...IssueFields }
      pageInfo { hasNextPage }
    }
    rateLimit { remaining limit resetAt }
  }
  ${PR_FIELDS}
  ${ISSUE_FIELDS}
`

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
  defaultBranchRef: { name: string; target: { oid?: string; statusCheckRollup?: Rollup } | null } | null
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
  autoMergeRequest: { enabledAt: string | null } | null
  mergeStateStatus: MergeStateStatus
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
interface PageInfo {
  hasNextPage: boolean
}

type SearchConn<T> = { nodes: (T | Record<string, never> | null)[] | null; pageInfo?: PageInfo } | null

export interface RepoIdsResponse {
  viewer: {
    login: string
    name: string | null
    avatarUrl: string
    repositories: { nodes: ({ id: string } | null)[]; pageInfo?: PageInfo }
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

export interface RawWorkflowRun {
  id: number
  name: string | null
  display_title: string
  run_number: number
  run_attempt?: number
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
  pull_requests?: unknown[]
}

export interface RawWorkflowRuns {
  total_count: number
  workflow_runs: RawWorkflowRun[]
}

export const MERGE_METHOD_QUERY = /* GraphQL */ `
  query MergeMethod($id: ID!) {
    node(id: $id) {
      ... on PullRequest {
        repository { viewerDefaultMergeMethod }
      }
    }
  }
`

export interface RawMergeMethodResponse {
  node: { repository?: { viewerDefaultMergeMethod: string } } | null
}

export const ENABLE_AUTO_MERGE_MUTATION = /* GraphQL */ `
  mutation EnableAutoMerge($id: ID!, $method: PullRequestMergeMethod!) {
    enablePullRequestAutoMerge(input: { pullRequestId: $id, mergeMethod: $method }) {
      clientMutationId
    }
  }
`

export const PR_DETAIL_QUERY = /* GraphQL */ `
  query PullRequestDetail($owner: String!, $name: String!, $number: Int!) {
    repository(owner: $owner, name: $name) {
      pullRequest(number: $number) {
        body
        mergeable
        headRefName
        baseRefName
        additions
        deletions
        changedFiles
        files(first: 20) {
          nodes {
            path
            additions
            deletions
          }
        }
        comments(last: 3) {
          nodes {
            id
            body
            createdAt
            author { login }
          }
        }
        commits(last: 1) {
          nodes {
            commit {
              statusCheckRollup {
                contexts(first: 30) {
                  nodes {
                    __typename
                    ... on CheckRun {
                      id
                      name
                      status
                      conclusion
                      detailsUrl
                    }
                    ... on StatusContext {
                      id
                      context
                      state
                      targetUrl
                    }
                  }
                }
              }
            }
          }
        }
      }
    }
  }
`

export type RawCheckContext =
  | {
      __typename: 'CheckRun'
      id: string
      name: string
      status: string
      conclusion: string | null
      detailsUrl: string | null
    }
  | {
      __typename: 'StatusContext'
      id: string
      context: string
      state: string
      targetUrl: string | null
    }

export interface RawPrDetailResponse {
  repository: {
    pullRequest: {
      body: string
      mergeable: 'MERGEABLE' | 'CONFLICTING' | 'UNKNOWN'
      headRefName: string
      baseRefName: string
      additions: number
      deletions: number
      changedFiles: number
      files: { nodes: ({ path: string; additions: number; deletions: number } | null)[] } | null
      comments: { nodes: ({ id: string; body: string; createdAt: string; author: { login: string } | null } | null)[] } | null
      commits: {
        nodes: {
          commit: {
            statusCheckRollup: {
              contexts: { nodes: (RawCheckContext | null)[] }
            } | null
          }
        }[]
      }
    } | null
  } | null
}

export interface RawWorkflowStep {
  name: string
  number: number
  status: string
  conclusion: string | null
}

export interface RawWorkflowJob {
  id: number
  name: string
  html_url: string
  status: string
  conclusion: string | null
  started_at: string | null
  completed_at: string | null
  steps?: RawWorkflowStep[]
}

export interface RawWorkflowJobsResponse {
  total_count: number
  jobs: RawWorkflowJob[]
}

export interface RawCheckAnnotation {
  path: string
  start_line: number
  annotation_level: string
  message: string
}

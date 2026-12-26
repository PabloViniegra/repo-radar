import type { MergeStateStatus, RepoLanguage, RunStatus } from '@/domain/types'

/**
 * Repos and searches are fetched in separate, smaller queries: one query with 100 repos
 * plus every search exceeds GitHub's ~10s GraphQL timeout and fails with a 502 that has
 * no CORS headers. Cost is still a handful of points out of 5,000/hour.
 */

const REPO_BASE_FIELDS = /* GraphQL */ `
  fragment RepoBaseFields on Repository {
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
    pullRequests(states: OPEN) { totalCount }
    issues(states: OPEN) { totalCount }
  }
`

const REPO_FIELDS = /* GraphQL */ `
  fragment RepoFields on Repository {
    ...RepoBaseFields
    defaultBranchRef {
      name
      target { ... on Commit { oid statusCheckRollup { state } } }
    }
  }
  ${REPO_BASE_FIELDS}
`

const ARCHIVED_REPO_FIELDS = /* GraphQL */ `
  fragment ArchivedRepoFields on Repository {
    ...RepoBaseFields
    defaultBranchRef {
      name
    }
  }
  ${REPO_BASE_FIELDS}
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
    assignees(first: 10) { nodes { login avatarUrl } }
    comments { totalCount }
  }
`

export const REPO_INDEX_QUERY = /* GraphQL */ `
  query RepoIndex($repoCount: Int!) {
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
        nodes { id isArchived }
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

export const ARCHIVED_REPOS_QUERY = /* GraphQL */ `
  query ArchivedRepos($ids: [ID!]!) {
    nodes(ids: $ids) { ...ArchivedRepoFields }
  }
  ${ARCHIVED_REPO_FIELDS}
`

export const REVIEW_SEARCH_QUERY = /* GraphQL */ `
  query ReviewSearch {
    reviewRequested: search(query: "is:pr is:open archived:false review-requested:@me", type: ISSUE, first: 50) {
      nodes { ...PrFields }
      pageInfo { hasNextPage }
    }
    rateLimit { remaining limit resetAt }
  }
  ${PR_FIELDS}
`

export const PERSONAL_PRS_SEARCH_QUERY = /* GraphQL */ `
  query PersonalPrsSearch {
    myPrs: search(query: "is:pr is:open archived:false author:@me", type: ISSUE, first: 50) {
      nodes { ...PrFields }
      pageInfo { hasNextPage }
    }
    assignedPrs: search(query: "is:pr is:open archived:false assignee:@me", type: ISSUE, first: 50) {
      nodes { ...PrFields }
      pageInfo { hasNextPage }
    }
  }
  ${PR_FIELDS}
`

export const ASSIGNED_ISSUES_SEARCH_QUERY = /* GraphQL */ `
  query AssignedIssuesSearch {
    assignedIssues: search(query: "is:issue is:open archived:false assignee:@me", type: ISSUE, first: 50) {
      nodes { ...IssueFields }
      pageInfo { hasNextPage }
    }
  }
  ${ISSUE_FIELDS}
`

export const SECONDARY_ISSUES_SEARCH_QUERY = /* GraphQL */ `
  query SecondaryIssuesSearch {
    myIssues: search(query: "is:issue is:open archived:false author:@me", type: ISSUE, first: 50) {
      nodes { ...IssueFields }
      pageInfo { hasNextPage }
    }
    repoIssues: search(query: "is:issue is:open archived:false user:@me", type: ISSUE, first: 50) {
      nodes { ...IssueFields }
      pageInfo { hasNextPage }
    }
  }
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
  primaryLanguage: RepoLanguage | null
  defaultBranchRef: { name: string; target?: { oid?: string; statusCheckRollup?: Rollup } | null } | null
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

export interface RepoIndexResponse {
  viewer: {
    login: string
    name: string | null
    avatarUrl: string
    repositories: { nodes: ({ id: string; isArchived: boolean } | null)[]; pageInfo?: PageInfo }
  }
}

export interface NodesResponse<T> {
  nodes: (T | Record<string, never> | null)[]
}

export interface ReviewSearchResponse {
  reviewRequested: SearchConn<RawPr>
  rateLimit: { remaining: number; limit: number; resetAt: string } | null
}

export interface PersonalPrsSearchResponse {
  myPrs: SearchConn<RawPr>
  assignedPrs: SearchConn<RawPr>
}

export interface AssignedIssuesSearchResponse {
  assignedIssues: SearchConn<RawIssue>
}

export interface SecondaryIssuesSearchResponse {
  myIssues: SearchConn<RawIssue>
  repoIssues: SearchConn<RawIssue>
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
                contexts(first: 100) {
                  totalCount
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
              contexts: { totalCount: number; nodes: (RawCheckContext | null)[] }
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

export const REPO_INSIGHTS_QUERY = /* GraphQL */ `
  query RepoInsights($ids: [ID!]!) {
    nodes(ids: $ids) {
      ... on Repository {
        id
        nameWithOwner
        isPrivate
        viewerCanAdminister
        licenseInfo { spdxId }
        repositoryTopics(first: 1) { totalCount }
        root: object(expression: "HEAD:") { ... on Tree { entries { name } } }
        workflows: object(expression: "HEAD:.github/workflows") { ... on Tree { entries { name } } }
        defaultBranchRef { name branchProtectionRule { id } }
        rulesets(first: 25, includeParents: true) { nodes { enforcement target conditions { refName { include exclude } } } }
        vulnerabilityAlerts(states: OPEN, first: 100) { totalCount nodes { securityVulnerability { severity } } }
      }
    }
  }
`

type RawTree = { entries?: { name: string }[] | null } | null

export interface RawRuleset {
  enforcement: string
  target: string | null
  conditions: { refName: { include: string[]; exclude: string[] } | null } | null
}

export interface RawRepoInsight {
  id: string
  nameWithOwner: string
  isPrivate: boolean
  viewerCanAdminister: boolean
  licenseInfo: { spdxId: string | null } | null
  repositoryTopics: { totalCount: number } | null
  root: RawTree
  workflows: RawTree
  defaultBranchRef: { name: string; branchProtectionRule: { id: string } | null } | null
  rulesets: { nodes: (RawRuleset | null)[] | null } | null
  vulnerabilityAlerts: {
    totalCount: number
    nodes: ({ securityVulnerability: { severity: string } | null } | null)[] | null
  } | null
}

export interface RawSecretAlert {
  number: number
}

export const ACTIVITY_SEARCH_QUERY = /* GraphQL */ `
  query ActivitySearch($merged: String!, $opened: String!, $closedIssues: String!) {
    merged: search(query: $merged, type: ISSUE, first: 50) { issueCount nodes { ...PrFields } }
    opened: search(query: $opened, type: ISSUE, first: 50) { issueCount nodes { ...PrFields } }
    closedIssues: search(query: $closedIssues, type: ISSUE, first: 50) { issueCount nodes { ...IssueFields } }
  }
  ${PR_FIELDS}
  ${ISSUE_FIELDS}
`

type CountedSearch<T> = { issueCount: number; nodes: (T | Record<string, never> | null)[] | null } | null

export interface ActivitySearchResponse {
  merged: CountedSearch<RawPr>
  opened: CountedSearch<RawPr>
  closedIssues: CountedSearch<RawIssue>
}

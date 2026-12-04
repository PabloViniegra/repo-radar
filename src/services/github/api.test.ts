import { QueryClient } from '@tanstack/vue-query'
import { afterEach, expect, it, vi } from 'vitest'
import type { Repo } from '@/domain/types'
import { fetchDashboard, fetchWorkflowRuns } from './api'
import { githubKeys } from '@/queries/keys'

const repo = (name: string): Repo => ({
  id: name, name, owner: 'demo', nameWithOwner: `demo/${name}`, url: '', description: null, isPrivate: false, isArchived: false,
  isFork: false, pushedAt: null, stargazerCount: 0, language: null, defaultBranch: 'main', defaultBranchSha: null, ci: null, openPrs: 0, openIssues: 0,
})

afterEach(() => {
  vi.unstubAllGlobals()
})

it('distinguishes an accessible repository with no Actions runs from a denied repository', async () => {
  vi.stubGlobal('fetch', (url: string) => Promise.resolve(url.includes('/denied/')
    ? Response.json({ message: 'Resource not accessible' }, { status: 403 })
    : Response.json({ workflow_runs: [] })))

  const result = await fetchWorkflowRuns('fixture', [repo('empty'), repo('denied')])

  expect(result.runs).toEqual([])
  expect(result.coverage).toEqual({ checked: 1, total: 2 })
})

it('retains the last Actions results and timestamp when all selected repositories fail', async () => {
  const repos = [repo('first'), repo('second')]
  const client = new QueryClient()
  const queryKey = githubKeys.workflowRuns(repos.map((repository) => repository.nameWithOwner))
  const queryFn = () => fetchWorkflowRuns('fixture', repos)
  const runUrl = 'https://github.com/demo/first/actions/runs/8'

  vi.stubGlobal('fetch', (url: string) => Promise.resolve(Response.json({
    workflow_runs: url.includes('/first/') ? [{
      id: 8, name: 'CI', display_title: 'Checks', run_number: 8, run_attempt: 1, html_url: runUrl,
      status: 'completed', conclusion: 'failure', head_branch: 'main', head_sha: 'abc', event: 'push',
      created_at: '2026-01-01T10:00:00Z', updated_at: '2026-01-01T10:05:00Z', repository: { full_name: 'demo/first' },
    }] : [],
  })))

  try {
    const previous = await client.fetchQuery({ queryKey, queryFn })
    expect(previous.runs.map((run) => run.url)).toEqual([runUrl])

    vi.stubGlobal('fetch', () => Promise.resolve(Response.json({ message: 'Resource not accessible' }, { status: 403 })))

    await expect(client.fetchQuery({ queryKey, queryFn })).rejects.toMatchObject({ kind: 'other' })
    expect(client.getQueryData(queryKey)).toEqual(previous)
  } finally {
    client.clear()
  }
})

it('preserves usable search data and marks reviews incomplete on a scoped GraphQL error', async () => {
  vi.stubGlobal('fetch', (_url: string, init: RequestInit) => Promise.resolve(
    String(init.body).includes('query RepoIds')
      ? Response.json({ data: { viewer: { login: 'demo', name: null, avatarUrl: '', repositories: { nodes: [], pageInfo: { hasNextPage: true } } } } })
      : Response.json({
        data: {
          reviewRequested: { nodes: [] }, myPrs: { nodes: [], pageInfo: { hasNextPage: true } }, assignedPrs: { nodes: [] },
          assignedIssues: null, myIssues: { nodes: [] }, repoIssues: { nodes: [] }, rateLimit: null,
        },
        errors: [{ message: 'Forbidden', path: ['reviewRequested', 'nodes', 0] }],
      }),
  ))

  const result = await fetchDashboard('fixture')

  expect(result.viewer.login).toBe('demo')
  expect(result.reviewRequested).toEqual([])
  expect(result.coverage).toEqual({ repos: 'limited', reviewRequested: 'incomplete', myPrs: 'limited', assignedIssues: 'incomplete' })
})

it('marks a run as belonging to an open pull request only when GitHub lists one', async () => {
  const raw = (id: number, pullRequests: unknown[]) => ({
    id, name: 'CI', display_title: 'Checks', run_number: id, run_attempt: 1, html_url: '', status: 'completed', conclusion: 'failure',
    head_branch: 'feat', head_sha: 'abc', event: 'pull_request', created_at: '2026-01-01T10:00:00Z', updated_at: '2026-01-01T10:00:00Z',
    repository: { full_name: 'demo/app' }, pull_requests: pullRequests,
  })

  vi.stubGlobal('fetch', () => Promise.resolve(Response.json({ workflow_runs: [raw(1, [{ number: 7 }]), raw(2, [])] })))

  const { runs } = await fetchWorkflowRuns('fixture', [repo('app')])

  expect(runs.map((run) => run.hasOpenPr)).toEqual([true, false])
})

import { QueryClient } from '@tanstack/vue-query'
import { afterEach, expect, it, vi } from 'vitest'
import type { Repo } from '@/domain/types'
import { fetchDashboard, fetchSecondaryIssues, fetchWorkflowRuns } from './api'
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

const rawRepo = (id: string, archived = false) => ({
  id,
  name: id,
  nameWithOwner: `demo/${id}`,
  url: `https://github.com/demo/${id}`,
  description: null,
  isPrivate: false,
  isArchived: archived,
  isFork: false,
  pushedAt: '2026-01-01T00:00:00Z',
  stargazerCount: 0,
  owner: { login: 'demo' },
  primaryLanguage: null,
  defaultBranchRef: { name: 'main', target: archived ? undefined : { oid: 'abc', statusCheckRollup: { state: 'SUCCESS' } } },
  pullRequests: { totalCount: 0 },
  issues: { totalCount: 0 },
})

it('preserves usable search data and marks reviews incomplete on a scoped GraphQL error', async () => {
  vi.stubGlobal('fetch', (_url: string, init: RequestInit) => {
    const body = String(init.body)

    if (body.includes('query ReposHead')) {
      return Promise.resolve(Response.json({
        data: {
          viewer: {
            login: 'demo',
            name: null,
            avatarUrl: '',
            firstRepos: { nodes: [] },
            repoIndex: { nodes: [], pageInfo: { hasNextPage: true } },
          },
        },
      }))
    }

    if (body.includes('query ReviewSearch')) {
      return Promise.resolve(Response.json({
        data: { reviewRequested: { nodes: [] }, rateLimit: null },
        errors: [{ message: 'Forbidden', path: ['reviewRequested', 'nodes', 0] }],
      }))
    }

    if (body.includes('query PersonalPrsSearch')) {
      return Promise.resolve(Response.json({
        data: { myPrs: { nodes: [], pageInfo: { hasNextPage: true } }, assignedPrs: { nodes: [] } },
      }))
    }

    return Promise.resolve(Response.json({ data: { assignedIssues: null } }))
  })

  const result = await fetchDashboard('fixture')

  expect(result.viewer.login).toBe('demo')
  expect(result.reviewRequested).toEqual([])
  expect(result.coverage).toEqual({ repos: 'limited', reviewRequested: 'incomplete', myPrs: 'limited', assignedIssues: 'incomplete' })
})

it('splits core searches into parallel GraphQL requests and loads secondary issues separately', async () => {
  const queries: string[] = []

  vi.stubGlobal('fetch', (_url: string, init: RequestInit) => {
    const body = String(init.body)
    queries.push(body)

    if (body.includes('query ReposHead')) {
      return Promise.resolve(Response.json({
        data: {
          viewer: {
            login: 'demo',
            name: null,
            avatarUrl: '',
            firstRepos: { nodes: [rawRepo('alpha')] },
            repoIndex: { nodes: [{ id: 'alpha', nameWithOwner: 'demo/alpha', isArchived: false, defaultBranchRef: { name: 'main' } }], pageInfo: { hasNextPage: false } },
          },
        },
      }))
    }

    if (body.includes('query ReviewSearch')) {
      return Promise.resolve(Response.json({ data: { reviewRequested: { nodes: [] }, rateLimit: null } }))
    }

    if (body.includes('query PersonalPrsSearch')) {
      return Promise.resolve(Response.json({ data: { myPrs: { nodes: [] }, assignedPrs: { nodes: [] } } }))
    }

    if (body.includes('query AssignedIssuesSearch')) {
      return Promise.resolve(Response.json({ data: { assignedIssues: { nodes: [] } } }))
    }

    if (body.includes('query SecondaryIssuesSearch')) {
      return Promise.resolve(Response.json({
        data: {
          myIssues: { nodes: [], pageInfo: { hasNextPage: true } },
          repoIssues: null,
        },
      }))
    }

    return Promise.reject(new Error(`Unexpected query: ${body}`))
  })

  const dashboard = await fetchDashboard('fixture')

  expect(dashboard.repos.map((r) => r.id)).toEqual(['alpha'])
  expect(queries.some((q) => q.includes('query ReviewSearch'))).toBe(true)
  expect(queries.some((q) => q.includes('query PersonalPrsSearch'))).toBe(true)
  expect(queries.some((q) => q.includes('query AssignedIssuesSearch'))).toBe(true)
  expect(queries.some((q) => q.includes('myIssues') || q.includes('repoIssues'))).toBe(false)
  expect(queries.some((q) => q.includes('query Repos('))).toBe(false)

  const secondary = await fetchSecondaryIssues('fixture')

  expect(secondary.myIssues).toEqual([])
  expect(secondary.repoIssues).toEqual([])
  expect(secondary.coverage).toEqual({ myIssues: 'limited', repoIssues: 'incomplete' })
})

it('skips statusCheckRollup for archived tail repos and notifies Actions candidates right after ReposHead', async () => {
  const first25 = Array.from({ length: 25 }, (_, i) => rawRepo(`r${i}`))
  const tailActive = rawRepo('tail-active', false)
  const tailArchived = rawRepo('tail-archived', true)

  const allIndex = [...first25, tailActive, tailArchived].map((r) => ({
    id: r.id,
    nameWithOwner: r.nameWithOwner,
    isArchived: r.isArchived,
    defaultBranchRef: { name: 'main' },
  }))

  let resolveSearch!: () => void

  const searchGate = new Promise<void>((resolve) => {
    resolveSearch = resolve
  })

  const receivedCandidates: string[][] = []
  const queries: string[] = []

  vi.stubGlobal('fetch', async (_url: string, init: RequestInit) => {
    const body = String(init.body)
    queries.push(body)

    if (body.includes('query ReposHead')) {
      return Response.json({
        data: {
          viewer: {
            login: 'demo',
            name: null,
            avatarUrl: '',
            firstRepos: { nodes: first25 },
            repoIndex: { nodes: allIndex, pageInfo: { hasNextPage: false } },
          },
        },
      })
    }

    if (body.includes('query Repos(')) {
      return Response.json({ data: { nodes: [tailActive] } })
    }

    if (body.includes('query ArchivedRepos(')) {
      return Response.json({ data: { nodes: [tailArchived] } })
    }

    await searchGate

    if (body.includes('query ReviewSearch')) return Response.json({ data: { reviewRequested: { nodes: [] }, rateLimit: null } })

    if (body.includes('query PersonalPrsSearch')) return Response.json({ data: { myPrs: { nodes: [] }, assignedPrs: { nodes: [] } } })

    return Response.json({ data: { assignedIssues: { nodes: [] } } })
  })

  const pending = fetchDashboard('fixture', {
    onRepoCandidates: (candidates) => {
      receivedCandidates.push(candidates.map((c) => c.nameWithOwner))
    },
  })

  await vi.waitFor(() => {
    expect(receivedCandidates).toHaveLength(1)
  })
  expect(receivedCandidates[0]).toContain('demo/tail-active')

  resolveSearch()
  const result = await pending

  expect(result.repos).toHaveLength(27)
  expect(result.repos.find((r) => r.id === 'tail-archived')?.ci).toBeNull()
  const archivedQuery = queries.find((q) => q.includes('query ArchivedRepos('))

  expect(archivedQuery).toBeDefined()
  expect(archivedQuery).not.toContain('statusCheckRollup')
})

it('fetches workflow runs with concurrency of 8 across candidate repos', async () => {
  let active = 0
  let peak = 0

  vi.stubGlobal('fetch', async () => {
    active += 1
    peak = Math.max(peak, active)
    await new Promise((resolve) => setTimeout(resolve, 15))
    active -= 1

    return Response.json({ workflow_runs: [] })
  })

  const repos = Array.from({ length: 12 }, (_, i) => repo(`r${i}`))

  await fetchWorkflowRuns('fixture', repos)

  expect(peak).toBe(8)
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

// @vitest-environment jsdom
import { createApp, defineComponent, h, nextTick } from 'vue'
import { createPinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import { QueryClient, VueQueryPlugin } from '@tanstack/vue-query'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { DashboardSnapshot } from '@/domain/types'
import { useAuthStore } from '@/stores/auth'
import IssuesView from '@/views/IssuesView.vue'
import { clearCache, readCache, writeCache } from './cache'
import { useDashboardQuery } from './github'
import { githubKeys } from './keys'
import { provideDashboard } from './useDashboard'

const cachedSnapshot: DashboardSnapshot = {
  viewer: { login: 'demo', name: 'Demo', avatarUrl: '' },
  repos: [],
  reviewRequested: [],
  myPrs: [],
  assignedPrs: [],
  assignedIssues: [],
  rateLimit: null,
  coverage: {},
  fetchedAt: '2026-01-01T00:00:00Z',
}

function mountQuery(queryClient: QueryClient, onSetup: (query: ReturnType<typeof useDashboardQuery>) => void) {
  const pinia = createPinia()
  const host = document.createElement('div')

  const Harness = defineComponent({
    setup() {
      const auth = useAuthStore()
      auth.token = 'tok'
      auth.status = 'signed-in'
      onSetup(useDashboardQuery())

      return () => h('div')
    },
  })

  const app = createApp(Harness).use(pinia).use(VueQueryPlugin, { queryClient })
  app.mount(host)

  return () => {
    app.unmount()
    queryClient.clear()
  }
}

beforeEach(() => {
  localStorage.clear()
  clearCache()
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: () => ({ matches: false, addEventListener: () => undefined, removeEventListener: () => undefined }),
  })
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('useDashboardQuery startup optimizations', () => {
  it('hydrates immediately from local SWR cache and refreshes in the background', async () => {
    writeCache('dashboard', cachedSnapshot, Date.now() - 120_000)

    vi.stubGlobal('fetch', (_url: string, init: RequestInit) => {
      const body = String(init.body)

      if (body.includes('query RepoIndex')) {
        return Promise.resolve(Response.json({
          data: {
            viewer: {
              login: 'fresh-user',
              name: 'Fresh',
              avatarUrl: '',
              repositories: { nodes: [], pageInfo: { hasNextPage: false } },
            },
          },
        }))
      }

      if (body.includes('query ReviewSearch')) return Promise.resolve(Response.json({ data: { reviewRequested: { nodes: [] }, rateLimit: null } }))

      if (body.includes('query PersonalPrsSearch')) return Promise.resolve(Response.json({ data: { myPrs: { nodes: [] }, assignedPrs: { nodes: [] } } }))

      return Promise.resolve(Response.json({ data: { assignedIssues: { nodes: [] } } }))
    })

    const queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: 60_000, retry: false } } })
    let observedLogin: string | undefined
    let queryRef!: ReturnType<typeof useDashboardQuery>

    const cleanup = mountQuery(queryClient, (query) => {
      queryRef = query
      observedLogin = query.data.value?.viewer.login
    })

    try {
      expect(observedLogin).toBe('demo')

      await vi.waitFor(() => {
        expect(queryRef.data.value?.viewer.login).toBe('fresh-user')
      })
      expect(readCache<DashboardSnapshot>('dashboard')?.data.viewer.login).toBe('fresh-user')
    } finally {
      cleanup()
    }
  })

  it('hydrates from local SWR cache even when auth.token resolves asynchronously after mount', async () => {
    writeCache('dashboard', cachedSnapshot, Date.now() - 120_000)

    vi.stubGlobal('fetch', (_url: string, init: RequestInit) => {
      const body = String(init.body)

      if (body.includes('query RepoIndex')) {
        return Promise.resolve(Response.json({
          data: {
            viewer: {
              login: 'fresh-user',
              name: 'Fresh',
              avatarUrl: '',
              repositories: { nodes: [], pageInfo: { hasNextPage: false } },
            },
          },
        }))
      }

      if (body.includes('query ReviewSearch')) return Promise.resolve(Response.json({ data: { reviewRequested: { nodes: [] }, rateLimit: null } }))

      if (body.includes('query PersonalPrsSearch')) return Promise.resolve(Response.json({ data: { myPrs: { nodes: [] }, assignedPrs: { nodes: [] } } }))

      return Promise.resolve(Response.json({ data: { assignedIssues: { nodes: [] } } }))
    })

    const pinia = createPinia()
    const queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: 60_000, retry: false } } })
    const host = document.createElement('div')
    let queryRef!: ReturnType<typeof useDashboardQuery>
    let authRef!: ReturnType<typeof useAuthStore>

    const Harness = defineComponent({
      setup() {
        authRef = useAuthStore()
        queryRef = useDashboardQuery()

        return () => h('div')
      },
    })

    const app = createApp(Harness).use(pinia).use(VueQueryPlugin, { queryClient })
    app.mount(host)

    try {
      authRef.token = 'tok'
      authRef.status = 'signed-in'

      expect(queryRef.data.value?.viewer.login).toBe('demo')
    } finally {
      app.unmount()
      queryClient.clear()
    }
  })

  it('prefetches Actions workflow runs into QueryClient as soon as repos resolve, before searches finish', async () => {
    let resolveSearch!: () => void

    const searchGate = new Promise<void>((resolve) => {
      resolveSearch = resolve
    })

    const restCalls: string[] = []

    vi.stubGlobal('fetch', async (url: string, init?: RequestInit) => {
      if (url.includes('/actions/runs')) {
        restCalls.push(url)

        return Response.json({ workflow_runs: [] })
      }

      const body = String(init?.body ?? '')

      if (body.includes('query RepoIndex')) {
        return Response.json({
          data: {
            viewer: {
              login: 'demo',
              name: null,
              avatarUrl: '',
              repositories: {
                nodes: [{ id: 'r1', isArchived: false }],
                pageInfo: { hasNextPage: false },
              },
            },
          },
        })
      }

      if (body.includes('query Repos(')) {
        return Response.json({
          data: {
            nodes: [{
              id: 'r1',
              name: 'app',
              nameWithOwner: 'demo/app',
              url: 'https://github.com/demo/app',
              description: null,
              isPrivate: false,
              isArchived: false,
              isFork: false,
              pushedAt: null,
              stargazerCount: 0,
              owner: { login: 'demo' },
              primaryLanguage: null,
              defaultBranchRef: { name: 'main', target: null },
              pullRequests: { totalCount: 0 },
              issues: { totalCount: 0 },
            }],
          },
        })
      }

      await searchGate

      if (body.includes('query ReviewSearch')) return Response.json({ data: { reviewRequested: { nodes: [] }, rateLimit: null } })

      if (body.includes('query PersonalPrsSearch')) return Response.json({ data: { myPrs: { nodes: [] }, assignedPrs: { nodes: [] } } })

      return Response.json({ data: { assignedIssues: { nodes: [] } } })
    })

    const queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: 60_000, retry: false } } })
    const cleanup = mountQuery(queryClient, () => undefined)

    try {
      await vi.waitFor(() => {
        expect(restCalls.some((u) => u.includes('/repos/demo/app/actions/runs'))).toBe(true)
      })
      expect(queryClient.getQueryData(githubKeys.workflowRuns(['demo/app']))).toBeDefined()
    } finally {
      resolveSearch()
      cleanup()
    }
  })

  it('does not leak previous session cache or write stale in-flight results after sign-out', async () => {
    writeCache('dashboard', cachedSnapshot, Date.now() - 120_000)

    let resolveUserA!: () => void

    const userAGate = new Promise<void>((resolve) => {
      resolveUserA = resolve
    })

    vi.stubGlobal('fetch', async (_url: string, init?: RequestInit) => {
      const body = String(init?.body ?? '')
      const authHeader = new Headers(init?.headers).get('Authorization')

      if (authHeader === 'Bearer tok-a') await userAGate

      if (body.includes('query RepoIndex')) {
        return Response.json({
          data: {
            viewer: {
              login: authHeader === 'Bearer tok-a' ? 'user-a' : 'user-b',
              name: null,
              avatarUrl: '',
              repositories: { nodes: [], pageInfo: { hasNextPage: false } },
            },
          },
        })
      }

      if (body.includes('query ReviewSearch')) return Response.json({ data: { reviewRequested: { nodes: [] }, rateLimit: null } })

      if (body.includes('query PersonalPrsSearch')) return Response.json({ data: { myPrs: { nodes: [] }, assignedPrs: { nodes: [] } } })

      if (body.includes('query SecondaryIssuesSearch')) return Response.json({ data: { myIssues: { nodes: [] }, repoIssues: { nodes: [] } } })

      return Response.json({ data: { assignedIssues: { nodes: [] } } })
    })

    const pinia = createPinia()
    const queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: 60_000, retry: false } } })
    const host = document.createElement('div')
    let authRef!: ReturnType<typeof useAuthStore>
    let dashboardRef!: ReturnType<typeof provideDashboard>

    const Harness = defineComponent({
      setup() {
        authRef = useAuthStore()
        authRef.token = 'tok-a'
        authRef.status = 'signed-in'
        dashboardRef = provideDashboard()

        return () => h('div')
      },
    })

    const app = createApp(Harness).use(pinia).use(VueQueryPlugin, { queryClient })
    app.mount(host)

    try {
      expect(dashboardRef.viewer?.login).toBe('demo')

      // Sign out while User A's fetch is still in flight
      authRef.token = null
      authRef.status = 'signed-out'
      await nextTick()

      // User A's in-flight fetch finishes after sign-out: must NOT repopulate localStorage
      resolveUserA()
      await new Promise((resolve) => setTimeout(resolve, 20))
      expect(readCache('dashboard')).toBeUndefined()
      expect(dashboardRef.viewer).toBeFalsy()

      // User B signs in without restarting the window: must NOT see User A's cached 'demo' data
      authRef.token = 'tok-b'
      authRef.status = 'signed-in'
      await nextTick()
      expect(dashboardRef.viewer?.login).not.toBe('demo')

      await vi.waitFor(() => {
        expect(dashboardRef.viewer?.login).toBe('user-b')
      })
    } finally {
      app.unmount()
      queryClient.clear()
    }
  })

  it('shows an error banner instead of an infinite skeleton when secondary issues fail', async () => {
    vi.stubGlobal('fetch', (_url: string, init?: RequestInit) => {
      const body = String(init?.body ?? '')

      if (body.includes('query RepoIndex')) {
        return Promise.resolve(Response.json({
          data: {
            viewer: {
              login: 'demo',
              name: null,
              avatarUrl: '',
              repositories: { nodes: [], pageInfo: { hasNextPage: false } },
            },
          },
        }))
      }

      if (body.includes('query ReviewSearch')) return Promise.resolve(Response.json({ data: { reviewRequested: { nodes: [] }, rateLimit: null } }))

      if (body.includes('query PersonalPrsSearch')) return Promise.resolve(Response.json({ data: { myPrs: { nodes: [] }, assignedPrs: { nodes: [] } } }))

      if (body.includes('query AssignedIssuesSearch')) return Promise.resolve(Response.json({ data: { assignedIssues: { nodes: [] } } }))

      return Promise.resolve(Response.json({ message: 'Bad Gateway' }, { status: 502 }))
    })

    const pinia = createPinia()
    const queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: 60_000, retry: false } } })
    const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/issues', component: IssuesView }] })
    const host = document.createElement('div')

    await router.push('/issues?tab=mine')
    await router.isReady()

    const Harness = defineComponent({
      setup() {
        const auth = useAuthStore()
        auth.token = 'tok'
        auth.status = 'signed-in'
        provideDashboard()

        return () => h(IssuesView)
      },
    })

    const app = createApp(Harness).use(pinia).use(router).use(VueQueryPlugin, { queryClient })
    app.mount(host)

    try {
      await vi.waitFor(() => {
        expect(host.textContent).toContain('Bad Gateway')
      })
      expect(host.querySelector('[aria-busy="true"]')).toBeNull()
    } finally {
      app.unmount()
      queryClient.clear()
    }
  })
})

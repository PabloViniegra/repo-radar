// @vitest-environment jsdom
import { QueryClient, VueQueryPlugin } from '@tanstack/vue-query'
import { createPinia } from 'pinia'
import { createApp, h, nextTick } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'
import { expect, it, vi } from 'vitest'
import QuickPeekDrawer from '@/components/domain/QuickPeekDrawer.vue'
import SessionScope from '@/components/domain/SessionScope.vue'
import type { DashboardSnapshot, Repo, RepoInsight, WorkflowRun, WorkflowRunDetail } from '@/domain/types'
import { githubKeys } from '@/queries/keys'
import { provideDashboard } from '@/queries/useDashboard'
import { useAuthStore } from '@/stores/auth'
import { usePeekStore } from '@/stores/peek'
import OverviewView from './OverviewView.vue'

function repo(name: string, ci: Repo['ci']): Repo {
  return {
    id: name,
    name,
    owner: 'test',
    nameWithOwner: `test/${name}`,
    url: `https://github.com/test/${name}`,
    description: null,
    isPrivate: false,
    isArchived: false,
    isFork: false,
    pushedAt: null,
    stargazerCount: 0,
    language: null,
    defaultBranch: 'main',
    defaultBranchSha: `${name}-head`,
    ci,
    openPrs: 0,
    openIssues: 0,
  }
}

function stubViewport(): void {
  vi.stubGlobal('matchMedia', (media: string) => ({
    media,
    matches: media.includes('prefers-reduced-motion: reduce'),
    addEventListener() {},
    removeEventListener() {},
  }))
  vi.stubGlobal('ResizeObserver', class {
    observe() {}
    disconnect() {}
  })
}

function snapshotOf(repos: Repo[]): DashboardSnapshot {
  return {
    viewer: { login: 'test', name: null, avatarUrl: '' },
    repos, reviewRequested: [], myPrs: [], assignedPrs: [], assignedIssues: [], myIssues: [], repoIssues: [], rateLimit: null,
  }
}

function safeInsight(name: string): RepoInsight {
  return {
    nameWithOwner: `test/${name}`, hasReadme: true, hasLicense: true, hasTopics: true, hasWorkflows: true,
    branchProtection: true, dependabot: { total: 0, bySeverity: { CRITICAL: 0, HIGH: 0, MODERATE: 0, LOW: 0 } }, secretAlerts: 0,
  }
}

async function mountOverview(queryClient: QueryClient) {
  stubViewport()

  const router = createRouter({
    history: createMemoryHistory(),
    routes: ['/', '/pulls', '/issues'].map((path) => ({ path, component: OverviewView })),
  })

  const root = document.body.appendChild(document.createElement('div'))

  const app = createApp({
    setup() {
      provideDashboard()

      return () => h(OverviewView)
    },
  })

  app.use(createPinia()).use(VueQueryPlugin, { queryClient }).use(router)
  await router.isReady()

  return {
    root,
    mount: () => app.mount(root),
    unmount() {
      app.unmount()
      queryClient.clear()
      root.remove()
      vi.unstubAllGlobals()
    },
  }
}

it('no afirma que todo está en orden hasta comprobar la seguridad de los repos actuales', async () => {
  const queryClient = new QueryClient()
  queryClient.setQueryData(githubKeys.dashboard(), snapshotOf([repo('web', 'SUCCESS')]))
  const { root, mount, unmount } = await mountOverview(queryClient)

  try {
    mount()
    expect(root.textContent).toContain('Comprobando alertas de seguridad…')
    expect(root.textContent).not.toContain('Todo en orden')

    queryClient.setQueryData(githubKeys.repoInsights(['web']), [safeInsight('web')])
    await vi.waitFor(() => expect(root.textContent).toContain('Todo en orden'))

    queryClient.setQueryData(githubKeys.dashboard(), snapshotOf([repo('web', 'SUCCESS'), repo('api', 'SUCCESS')]))
    await vi.waitFor(() => expect(root.textContent).toContain('Comprobando alertas de seguridad…'))
    expect(root.textContent).not.toContain('Todo en orden')

    queryClient.setQueryData(githubKeys.repoInsights(['api', 'web']), [safeInsight('web')])
    await vi.waitFor(() => expect(root.textContent).toContain('No se han podido leer las alertas de Dependabot en 1 repositorio.'))
  } finally {
    unmount()
  }
})

it('explica un fallo de seguridad sin conexión aunque haya datos previos y permite reintentar', async () => {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const insightsKey = githubKeys.repoInsights(['web'])
  let insightRequests = 0

  queryClient.setQueryData(githubKeys.dashboard(), snapshotOf([repo('web', 'SUCCESS')]))
  queryClient.setQueryData(insightsKey, [safeInsight('web')])
  const { root, mount, unmount } = await mountOverview(queryClient)

  vi.stubGlobal('fetch', (_url: string, init?: RequestInit) => {
    if (!String(init?.body).includes('query RepoInsights')) return new Promise<Response>(() => {})
    insightRequests += 1

    if (insightRequests === 1) return Promise.reject(new TypeError('Failed to fetch'))

    return Promise.resolve(Response.json({ data: { nodes: [{
      id: 'web', nameWithOwner: 'test/web', isPrivate: true, viewerCanAdminister: false, defaultBranchRef: null, vulnerabilityAlerts: null,
    }] } }))
  })

  try {
    mount()
    useAuthStore().token = 'test-token'
    await vi.waitFor(() => expect(root.textContent).toContain('Todo en orden'))

    void queryClient.refetchQueries({ queryKey: insightsKey })
    await vi.waitFor(() => expect(root.textContent).toContain('No se han podido comprobar las alertas de seguridad.'))
    expect(root.textContent).not.toContain('Todo en orden')

    const retry = [...root.querySelectorAll('button')].find((b) => b.textContent?.includes('Reintentar'))

    if (!retry) throw new Error('Falta el botón Reintentar')

    retry.click()
    await vi.waitFor(() => expect(root.textContent).toContain('Todo en orden'))
    expect(insightRequests).toBe(2)
    expect(root.textContent).not.toContain('No se han podido comprobar')
  } finally {
    unmount()
  }
})

it('enfoca el paso del intento seleccionado y devuelve el foco al último abridor con Escape', async () => {
  stubViewport()

  const failingRepo = repo('api', 'FAILURE')
  const queryClient = new QueryClient()

  const run: WorkflowRun = {
    id: 2, name: 'CI', title: 'Checks', runNumber: 2, attempt: 2, repo: failingRepo.nameWithOwner,
    url: `${failingRepo.url}/actions/runs/2`, status: 'completed', conclusion: 'failure', branch: 'main', sha: 'api-head',
    event: 'push', createdAt: '2026-01-01T10:00:00Z', updatedAt: '2026-01-01T10:05:00Z', startedAt: null, isDefaultBranch: true, hasOpenPr: false,
  }

  const previous = { ...run, id: 1, sha: 'previous-head', name: 'CI anterior' }

  const router = createRouter({
    history: createMemoryHistory(),
    routes: ['/', '/pulls', '/issues'].map((path) => ({ path, component: OverviewView })),
  })

  const root = document.body.appendChild(document.createElement('div'))

  queryClient.setQueryData<DashboardSnapshot>(githubKeys.dashboard(), {
    viewer: { login: 'test-focus', name: null, avatarUrl: '' },
    repos: [failingRepo], reviewRequested: [], myPrs: [], assignedPrs: [],
    assignedIssues: [], myIssues: [], repoIssues: [], rateLimit: null,
  })
  queryClient.setQueryData(githubKeys.workflowRuns([run.repo]), { runs: [previous, run], rateLimit: null })

  const oldDetail: WorkflowRunDetail = {
    jobs: [{
      id: 8, name: 'Intento anterior', url: run.url, status: 'completed', conclusion: 'failure', startedAt: null, completedAt: null,
      steps: [{ number: 9, name: 'Paso del intento anterior', status: 'completed', conclusion: 'failure' }],
    }],
    annotations: [],
  }

  queryClient.setQueryData(githubKeys.runDetail(previous.repo, previous.id, previous.attempt), oldDetail)

  const app = createApp({
    setup() {
      provideDashboard()
      const peek = usePeekStore()

      return () => h(SessionScope, null, () => [
        h('button', { onClick: () => peek.toggle({ kind: 'run', run: previous }) }, 'Abrir ejecución anterior'),
        h(OverviewView),
        h(QuickPeekDrawer),
      ])
    },
  })

  app.use(createPinia()).use(VueQueryPlugin, { queryClient }).use(router)

  try {
    await router.isReady()
    app.mount(root)

    const firstOpener = root.querySelector<HTMLButtonElement>('button')
    const alert = root.querySelector<HTMLElement>('a[data-row][aria-label^="CI fallando en main"]')

    if (!firstOpener || !alert) throw new Error('Faltan los controles de inspección')

    firstOpener.focus()
    firstOpener.click()
    await nextTick()
    expect(root.querySelector('aside h2')?.textContent).toBe('CI anterior')
    expect(document.activeElement).toBe(root.querySelector('aside h2'))

    queryClient.setQueryData(githubKeys.workflowRuns([run.repo]), {
      runs: [{ ...previous, attempt: previous.attempt + 1, status: 'queued', conclusion: null }, run],
      rateLimit: null,
    })
    await vi.waitFor(() => expect(root.querySelector('aside')?.textContent).toContain('En cola'))

    queryClient.setQueryData(githubKeys.workflowRuns([run.repo]), { runs: [run], rateLimit: null })
    await vi.waitFor(() => expect(root.querySelector('aside')?.textContent).toContain('Último estado conocido: intento 3, En cola.'))
    expect(root.querySelector('aside [aria-label="Relanzar jobs fallidos"]')).toBeNull()

    alert.focus()
    alert.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true }))
    await nextTick()
    expect(root.querySelector('aside h2')?.textContent).toBe('CI')
    expect(document.activeElement).toBe(alert)

    queryClient.setQueryData<WorkflowRunDetail>(githubKeys.runDetail(run.repo, run.id, run.attempt), {
      jobs: [{
        id: 3, name: 'Tests', url: run.url, status: 'completed', conclusion: 'failure', startedAt: null, completedAt: null,
        steps: [{ number: 2, name: 'Ejecutar pruebas', status: 'completed', conclusion: 'failure' }],
      }],
      annotations: [],
    })

    await vi.waitFor(() => expect(document.activeElement?.textContent?.trim()).toBe('2. Ejecutar pruebas'))
    document.activeElement?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))

    await vi.waitFor(() => expect(document.activeElement).toBe(alert))
    expect(root.querySelector('aside')).toBeNull()
  } finally {
    app.unmount()
    queryClient.clear()
    root.remove()
    localStorage.removeItem('repo-radar:visit-changes:v1:test-focus')
    vi.unstubAllGlobals()
  }
})

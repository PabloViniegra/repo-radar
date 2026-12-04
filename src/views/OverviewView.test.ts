// @vitest-environment jsdom
import { QueryClient, VueQueryPlugin } from '@tanstack/vue-query'
import { createPinia } from 'pinia'
import { createApp, h, nextTick } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'
import { expect, it, vi } from 'vitest'
import QuickPeekDrawer from '@/components/domain/QuickPeekDrawer.vue'
import SessionScope from '@/components/domain/SessionScope.vue'
import type { DashboardSnapshot, Repo, WorkflowRun, WorkflowRunDetail } from '@/domain/types'
import { githubKeys } from '@/queries/keys'
import { provideDashboard } from '@/queries/useDashboard'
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

it('abre los repositorios con CI fallando y limpia la búsqueda anterior', async () => {
  stubViewport()
  const queryClient = new QueryClient()
  queryClient.setQueryData<DashboardSnapshot>(githubKeys.dashboard(), {
    viewer: { login: 'test', name: null, avatarUrl: '' },
    repos: [repo('api', 'FAILURE'), repo('web', 'SUCCESS')],
    reviewRequested: [],
    myPrs: [],
    assignedPrs: [],
    assignedIssues: [],
    myIssues: [],
    repoIssues: [],
    rateLimit: null,
  })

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

  try {
    await router.isReady()
    app.mount(root)

    const filter = root.querySelector<HTMLInputElement>('[data-filter]')

    if (!filter) throw new Error('No se encontró el filtro de repositorios')
    filter.value = 'web'
    filter.dispatchEvent(new Event('input', { bubbles: true }))
    await nextTick()

    const total = root.querySelector<HTMLButtonElement>('button[aria-label^="1 repo con CI fallando:"]')
    expect(total).not.toBeNull()
    total?.click()
    await nextTick()
    await nextTick()

    const repositories = root.querySelector('section:last-child')
    const names = [...(repositories?.querySelectorAll('a[data-row]') ?? [])].map((link) => link.getAttribute('href'))
    expect(names).toEqual(['https://github.com/test/api'])
    expect(filter.value).toBe('')
    expect(document.activeElement).toBe(repositories?.querySelector('h2'))
  } finally {
    app.unmount()
    queryClient.clear()
    root.remove()
    vi.unstubAllGlobals()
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

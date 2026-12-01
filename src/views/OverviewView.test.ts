// @vitest-environment jsdom
import { QueryClient, VueQueryPlugin } from '@tanstack/vue-query'
import { createPinia } from 'pinia'
import { createApp, h, nextTick } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'
import { expect, it, vi } from 'vitest'
import type { DashboardSnapshot, Repo } from '@/domain/types'
import { githubKeys } from '@/queries/keys'
import { provideDashboard } from '@/queries/useDashboard'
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
    ci,
    openPrs: 0,
    openIssues: 0,
  }
}

it('abre los repositorios con CI fallando y limpia la búsqueda anterior', async () => {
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

    const total = root.querySelector<HTMLButtonElement>('button[aria-label="1 repo con CI fallando"]')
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

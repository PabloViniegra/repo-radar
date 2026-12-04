// @vitest-environment jsdom
import { QueryClient, VueQueryPlugin } from '@tanstack/vue-query'
import { createPinia } from 'pinia'
import { createApp, h } from 'vue'
import { expect, it, vi } from 'vitest'
import type { WorkflowRun } from '@/domain/types'
import { useAuthStore } from '@/stores/auth'
import RerunButton from './RerunButton.vue'

it('blocks another POST from either control after GitHub accepts the same attempt', async () => {
  const fetchRequest = vi.fn(() => Promise.resolve(new Response(null, { status: 201 })))
  vi.stubGlobal('fetch', fetchRequest)
  vi.stubGlobal('matchMedia', (media: string) => ({
    media,
    matches: media.includes('prefers-reduced-motion: reduce'),
    addEventListener() {},
    removeEventListener() {},
  }))

  const run: WorkflowRun = {
    id: 8, name: 'CI', title: 'Checks', runNumber: 8, attempt: 1, repo: 'test/api',
    url: 'https://github.com/test/api/actions/runs/8', status: 'completed', conclusion: 'failure', branch: 'main', sha: 'head',
    event: 'push', createdAt: '2026-01-01T10:00:00Z', updatedAt: '2026-01-01T10:05:00Z', startedAt: null, isDefaultBranch: true, hasOpenPr: false,
  }

  const client = new QueryClient()
  const root = document.body.appendChild(document.createElement('div'))

  const app = createApp({
    setup() {
      useAuthStore().token = 'fixture'

      return () => h('div', [
        h(RerunButton, { run, mode: 'failed' }),
        h(RerunButton, { run, mode: 'failed' }),
      ])
    },
  })

  app.use(createPinia()).use(VueQueryPlugin, { queryClient: client }).mount(root)

  try {
    const [row, inspection] = root.querySelectorAll('button')

    row.click()
    await vi.waitFor(() => expect(inspection.getAttribute('aria-label')).toBe('Relanzamiento solicitado'))

    expect(row.getAttribute('aria-disabled')).toBe('true')
    expect(inspection.getAttribute('aria-disabled')).toBe('true')
    row.click()
    inspection.click()
    await vi.waitFor(() => expect(client.isMutating()).toBe(0))

    expect(fetchRequest).toHaveBeenCalledExactlyOnceWith(
      'https://api.github.com/repos/test/api/actions/runs/8/rerun-failed-jobs',
      expect.objectContaining({ method: 'POST' }),
    )
  } finally {
    app.unmount()
    client.clear()
    root.remove()
    vi.unstubAllGlobals()
  }
})

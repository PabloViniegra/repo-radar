// @vitest-environment jsdom
import { createApp, nextTick } from 'vue'
import { expect, it } from 'vitest'
import type { VisitEvent } from '@/domain/changes'
import VisitChanges from './VisitChanges.vue'

it('empieza plegado y muestra todos los cambios al abrirlo', async () => {
  const events = Array.from({ length: 7 }, (_, i): VisitEvent => ({
    id: `e${i}`, kind: 'ci-failed', repo: `test/repo-${i}`, branch: 'main', at: '2026-01-01T10:00:00Z',
  }))

  const root = document.body.appendChild(document.createElement('div'))
  const app = createApp(VisitChanges, { events })

  try {
    app.mount(root)
    const toggle = root.querySelector<HTMLButtonElement>('button[aria-expanded]')
    const list = root.querySelector<HTMLElement>('#visit-changes-list')

    if (!toggle || !list) throw new Error('Faltan los controles de cambios')

    expect(toggle.getAttribute('aria-expanded')).toBe('false')
    expect(list.style.display).toBe('none')

    toggle.click()
    await nextTick()
    expect(toggle.getAttribute('aria-expanded')).toBe('true')
    expect(list.style.display).toBe('')
    expect(list.querySelectorAll('a[data-row]')).toHaveLength(7)
  } finally {
    app.unmount()
    root.remove()
  }
})

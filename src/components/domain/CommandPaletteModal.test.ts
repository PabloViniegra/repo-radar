// @vitest-environment jsdom
import { createApp, h, nextTick, ref } from 'vue'
import { expect, it, vi } from 'vitest'
import CommandPaletteModal from './CommandPaletteModal.vue'

it('abre y cierra la paleta con foco contenido cuando showModal no está disponible', async () => {
  vi.stubGlobal('HTMLDialogElement', undefined)
  const root = document.body.appendChild(document.createElement('div'))
  root.id = 'app'

  const open = ref(false)

  const app = createApp(() => [
    h('button', { onClick: () => (open.value = true) }, 'Buscar'),
    h(CommandPaletteModal, {
      modelValue: open.value,
      'onUpdate:modelValue': (value) => (open.value = value),
    }, () => h('input', { 'aria-label': 'Buscar en la paleta' })),
  ])

  app.mount(root)

  try {
    const trigger = root.querySelector('button')
    trigger?.focus()
    trigger?.click()
    await nextTick()
    await nextTick()

    const dialog = document.querySelector('[role="dialog"]')
    const input = dialog?.querySelector('input')
    expect(dialog?.getAttribute('aria-modal')).toBe('true')
    expect(root.getAttribute('aria-hidden')).toBe('true')
    expect(document.activeElement).toBe(input)

    trigger?.focus()
    expect(document.activeElement).toBe(input)

    input?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))
    await nextTick()

    expect(open.value).toBe(false)
    expect(root.hasAttribute('aria-hidden')).toBe(false)
    expect(document.activeElement).toBe(trigger)
  } finally {
    app.unmount()
    root.remove()
    vi.unstubAllGlobals()
  }
})

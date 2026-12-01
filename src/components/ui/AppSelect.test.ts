// @vitest-environment jsdom
import { createApp, h, nextTick, ref } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import AppSelect from './AppSelect.vue'

interface Option {
  value: string
  label: string
}

const OPTIONS: Option[] = [
  { value: 'health', label: 'Orden: Estado' },
  { value: 'activity', label: 'Orden: Actividad' },
  { value: 'name', label: 'Orden: Nombre' },
]

function mountSelect(initial = 'health', wrapInLabel = false) {
  const root = document.body.appendChild(document.createElement('div'))
  const selected = ref(initial)
  const options = ref<Option[]>([...OPTIONS])
  const disabled = ref(false)

  const renderSelect = () =>
    h(AppSelect<string>, {
      options: options.value,
      label: 'Ordenar repositorios',
      disabled: disabled.value,
      modelValue: selected.value,
      'onUpdate:modelValue': (value: string) => {
        selected.value = value
      },
    })

  const app = createApp(() => (wrapInLabel ? h('label', [h('span', 'Ordenar'), renderSelect()]) : renderSelect()))
  app.mount(root)

  return {
    root,
    selected,
    options,
    disabled,
    cleanup() {
      app.unmount()
      root.remove()
    },
  }
}

beforeEach(() => {
  vi.stubGlobal('matchMedia', (media: string) => ({
    media,
    matches: media.includes('prefers-reduced-motion: reduce'),
    addEventListener() {},
    removeEventListener() {},
  }))
  HTMLElement.prototype.scrollIntoView = vi.fn()
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('AppSelect', () => {
  it('opens the styled listbox and selects an option on click', async () => {
    const { root, selected, cleanup } = mountSelect()

    try {
      const trigger = root.querySelector<HTMLButtonElement>('[role="combobox"]')
      expect(trigger?.textContent?.trim()).toBe('Orden: Estado')
      expect(trigger?.getAttribute('aria-expanded')).toBe('false')

      trigger?.click()
      await nextTick()

      const listbox = document.querySelector('[role="listbox"]')
      expect(listbox).not.toBeNull()
      expect(trigger?.getAttribute('aria-expanded')).toBe('true')

      const options = [...document.querySelectorAll<HTMLElement>('[role="option"]')]
      expect(options).toHaveLength(3)
      expect(options[0].getAttribute('aria-selected')).toBe('true')

      options[1].click()
      await nextTick()

      expect(selected.value).toBe('activity')
      expect(document.querySelector('[role="listbox"]')).toBeNull()
      expect(trigger?.textContent?.trim()).toBe('Orden: Actividad')
    } finally {
      cleanup()
    }
  })

  it('supports keyboard navigation, Enter to select, Tab and Escape to cancel', async () => {
    const { root, selected, cleanup } = mountSelect()

    try {
      const trigger = root.querySelector<HTMLButtonElement>('[role="combobox"]')
      trigger?.focus()

      trigger?.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }))
      await nextTick()
      expect(document.querySelector('[role="listbox"]')).not.toBeNull()

      trigger?.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }))
      await nextTick()
      trigger?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }))
      await nextTick()

      expect(selected.value).toBe('activity')
      expect(document.querySelector('[role="listbox"]')).toBeNull()

      trigger?.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true, cancelable: true }))
      await nextTick()
      trigger?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true, cancelable: true }))
      await nextTick()
      trigger?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))
      await nextTick()

      expect(selected.value).toBe('activity')
      expect(document.querySelector('[role="listbox"]')).toBeNull()

      trigger?.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }))
      await nextTick()
      trigger?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true }))
      await nextTick()

      expect(document.querySelector('[role="listbox"]')).toBeNull()
    } finally {
      cleanup()
    }
  })

  it('supports multi-character typeahead including spaces without closing or opening prematurely', async () => {
    const { root, selected, cleanup } = mountSelect()

    try {
      const trigger = root.querySelector<HTMLButtonElement>('[role="combobox"]')
      trigger?.focus()

      for (const key of 'orden: a') {
        trigger?.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }))
      }

      await nextTick()

      expect(selected.value).toBe('activity')
      expect(document.querySelector('[role="listbox"]')).toBeNull()
    } finally {
      cleanup()
    }
  })

  it('toggles cleanly when wrapped inside a <label>', async () => {
    const { root, cleanup } = mountSelect('health', true)

    try {
      const label = root.querySelector('label')
      const span = label?.querySelector('span')
      expect(label).not.toBeNull()

      span?.dispatchEvent(new Event('pointerdown', { bubbles: true }))
      label?.click()
      await nextTick()
      expect(document.querySelector('[role="listbox"]')).not.toBeNull()

      span?.dispatchEvent(new Event('pointerdown', { bubbles: true }))
      label?.click()
      await nextTick()
      expect(document.querySelector('[role="listbox"]')).toBeNull()
    } finally {
      cleanup()
    }
  })

  it('closes on outside pointerdown, outside focusin, disabled change or emptied options', async () => {
    const { root, disabled, options, cleanup } = mountSelect()
    const outsideInput = document.body.appendChild(document.createElement('input'))

    try {
      const trigger = root.querySelector<HTMLButtonElement>('[role="combobox"]')

      trigger?.click()
      await nextTick()
      expect(document.querySelector('[role="listbox"]')).not.toBeNull()
      document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }))
      await nextTick()
      expect(document.querySelector('[role="listbox"]')).toBeNull()

      trigger?.click()
      await nextTick()
      outsideInput.focus()
      await nextTick()
      expect(document.querySelector('[role="listbox"]')).toBeNull()

      trigger?.click()
      await nextTick()
      disabled.value = true
      await nextTick()
      expect(document.querySelector('[role="listbox"]')).toBeNull()

      disabled.value = false
      await nextTick()
      trigger?.click()
      await nextTick()
      options.value = []
      await nextTick()
      expect(document.querySelector('[role="listbox"]')).toBeNull()
    } finally {
      outsideInput.remove()
      cleanup()
    }
  })
})

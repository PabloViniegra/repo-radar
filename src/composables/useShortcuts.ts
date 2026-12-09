import { onBeforeUnmount, onMounted, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useDashboard } from '@/queries/useDashboard'
import { useAgentStore } from '@/stores/agent'
import { useOverviewStore } from '@/stores/overview'
import { useSettingsStore } from '@/stores/settings'
import { usePalette } from './usePalette'
import { useEveOnboarding } from './useEveOnboarding'
import { useShortcutHelp } from './useShortcutHelp'

const GO_TARGETS = new Map([
  ['o', '/'],
  ['p', '/pulls'],
  ['a', '/actions'],
  ['i', '/issues'],
  ['h', '/health'],
  ['d', '/activity'],
  ['s', '/settings'],
])

function isTyping(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  const role = target.getAttribute('role')

  return (
    target.tagName === 'INPUT' ||
    target.tagName === 'TEXTAREA' ||
    target.tagName === 'SELECT' ||
    role === 'combobox' ||
    role === 'listbox' ||
    target.isContentEditable
  )
}

function focusedRow(): HTMLElement | null {
  const el = document.activeElement

  return el instanceof HTMLElement && el.dataset.row !== undefined ? el : null
}

/** Move focus between rows marked with `data-row` inside <main>. */
function moveRow(delta: number): void {
  const rows = Array.from(document.querySelectorAll<HTMLElement>('main [data-row]'))

  if (!rows.length) return
  const current = rows.findIndex((row) => row === document.activeElement)
  const next = current === -1 ? (delta > 0 ? 0 : rows.length - 1) : Math.min(rows.length - 1, Math.max(0, current + delta))
  rows[next].focus()
  rows[next].scrollIntoView({ block: 'nearest' })
}

/** DESIGN.md › Components › Keyboard. */
export function useShortcuts(): void {
  const router = useRouter()
  const dashboard = useDashboard()
  const palette = usePalette()
  const agent = useAgentStore()
  const overview = useOverviewStore()
  const settings = useSettingsStore()
  const help = useShortcutHelp()
  const eveOnboarding = useEveOnboarding()
  let pendingG: ReturnType<typeof setTimeout> | null = null

  function clearPendingGo() {
    if (pendingG) clearTimeout(pendingG)
    pendingG = null
  }

  watch([() => settings.characterShortcuts, palette.open, help.open, eveOnboarding.open], clearPendingGo, { flush: 'sync' })

  const onKey = (e: KeyboardEvent) => {
    if (e.defaultPrevented || help.open.value || eveOnboarding.open.value) return

    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault()
      palette.toggle()

      return
    }

    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'j') {
      e.preventDefault()

      if (!palette.open.value) agent.toggle()

      return
    }

    if (palette.open.value || isTyping(e.target) || e.metaKey || e.ctrlKey || e.altKey) return

    if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && focusedRow()) {
      e.preventDefault()
      moveRow(e.key === 'ArrowDown' ? 1 : -1)

      return
    }

    const row = e.key === ' ' ? focusedRow() : null

    if (row) {
      const trigger = row.closest('.row')?.querySelector<HTMLButtonElement>('[data-peek]')

      if (trigger) {
        e.preventDefault()
        trigger.click()

        return
      }

      // A link row has no Space action; without this the list scrolls away from the focused row.
      if (row instanceof HTMLAnchorElement) {
        e.preventDefault()

        return
      }
    }

    if (!settings.characterShortcuts) return

    if (pendingG) {
      clearPendingGo()
      const target = GO_TARGETS.get(e.key)

      if (target) {
        e.preventDefault()
        router.push(target)
      }

      return
    }

    switch (e.key) {
      case 'g':
        pendingG = setTimeout(() => (pendingG = null), 1000)
        break
      case '/': {
        e.preventDefault()
        const filter = document.querySelector<HTMLInputElement>('main [data-filter]')

        if (filter) filter.focus()
        else palette.show()

        break
      }

      case 'r':
        dashboard.sync()
        break
      case '?':
        e.preventDefault()
        help.show()
        break
      case 'f':
        if (router.currentRoute.value.path === '/') overview.cycleScope()

        break
      case 'j':
      case 'k':
        e.preventDefault()
        moveRow(e.key === 'j' ? 1 : -1)
        break
      case 'o':
        focusedRow()?.click()

        break
    }
  }

  onMounted(() => window.addEventListener('keydown', onKey))
  onBeforeUnmount(() => {
    clearPendingGo()
    window.removeEventListener('keydown', onKey)
  })
}

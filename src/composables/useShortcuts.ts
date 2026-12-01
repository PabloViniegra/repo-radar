import { onBeforeUnmount, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useDashboard } from '@/queries/useDashboard'
import { useAgentStore } from '@/stores/agent'
import { useOverviewStore } from '@/stores/overview'
import { usePalette } from './usePalette'
import { useShortcutHelp } from './useShortcutHelp'

const GO_TARGETS = new Map([
  ['o', '/'],
  ['p', '/pulls'],
  ['a', '/actions'],
  ['i', '/issues'],
  ['s', '/settings'],
])

function isTyping(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLElement &&
    (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable)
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
  const help = useShortcutHelp()
  let pendingG: ReturnType<typeof setTimeout> | null = null

  const onKey = (e: KeyboardEvent) => {
    if (help.open.value) return

    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault()
      palette.toggle()

      return
    }

    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'j') {
      e.preventDefault()
      agent.toggle()

      return
    }

    if (palette.open.value || isTyping(e.target) || e.metaKey || e.ctrlKey || e.altKey) return

    if (pendingG) {
      clearTimeout(pendingG)
      pendingG = null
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
      case 'ArrowDown':
        if (e.key === 'j' || focusedRow()) {
          e.preventDefault()
          moveRow(1)
        }

        break
      case 'k':
      case 'ArrowUp':
        if (e.key === 'k' || focusedRow()) {
          e.preventDefault()
          moveRow(-1)
        }

        break
      case 'o':
        focusedRow()?.click()

        break
    }
  }

  onMounted(() => window.addEventListener('keydown', onKey))
  onBeforeUnmount(() => window.removeEventListener('keydown', onKey))
}

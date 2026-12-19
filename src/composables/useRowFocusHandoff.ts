import { onBeforeUnmount } from 'vue'

// Row action buttons unmount once their action succeeds; keep keyboard focus on the row instead of <body>.
export function useRowFocusHandoff(target: () => HTMLElement | null): void {
  onBeforeUnmount(() => {
    const el = target()

    if (el && document.activeElement === el) {
      el.parentElement?.querySelector<HTMLElement>('[data-row], [data-focus-handoff]')?.focus()
    }
  })
}

import { onBeforeUnmount, type ShallowRef } from 'vue'

// Row action buttons unmount once their action succeeds; keep keyboard focus on the row instead of <body>.
export function useRowFocusHandoff(button: Readonly<ShallowRef<HTMLElement | null>>): void {
  onBeforeUnmount(() => {
    if (button.value && document.activeElement === button.value) {
      button.value.parentElement?.querySelector<HTMLElement>('[data-row], [data-focus-handoff]')?.focus()
    }
  })
}

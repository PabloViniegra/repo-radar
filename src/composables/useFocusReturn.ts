import { nextTick, watch, type Ref } from 'vue'

export function useFocusReturn(isOpen: () => boolean, container: Readonly<Ref<HTMLElement | null>>): void {
  let returnTo: HTMLElement | null = null

  // Pre-flush so the container is still mounted when we check whether it holds focus.
  watch(isOpen, async (open) => {
    if (open) {
      const current = document.activeElement

      returnTo = current instanceof HTMLElement && current !== document.body ? current : null

      return
    }

    const hadFocus = container.value?.contains(document.activeElement) ?? false
    const target = returnTo

    returnTo = null

    if (!hadFocus) return

    await nextTick()

    const next = target?.isConnected ? target : document.getElementById('contenido-principal')

    next?.focus()
  })
}

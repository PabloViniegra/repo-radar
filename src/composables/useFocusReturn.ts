import { nextTick, watch, type Ref } from 'vue'

export function useFocusReturn(activeTarget: () => boolean | object | null, container: Readonly<Ref<HTMLElement | null>>): void {
  let returnTo: HTMLElement | null = null

  // Pre-flush so the container is still mounted when we check whether it holds focus.
  watch(activeTarget, async (target) => {
    if (target) {
      const current = document.activeElement

      if (container.value?.contains(current)) return

      returnTo = current instanceof HTMLElement && current !== document.body ? current : null

      return
    }

    const hadFocus = container.value?.contains(document.activeElement) ?? false
    const origin = returnTo

    returnTo = null

    if (!hadFocus) return

    await nextTick()

    const next = origin?.isConnected ? origin : document.getElementById('contenido-principal')

    next?.focus()
  })
}

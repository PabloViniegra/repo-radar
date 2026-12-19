import { ref } from 'vue'

function createOverlay() {
  const open = ref(false)

  const overlay = {
    open,
    show: () => (open.value = true),
    hide: () => (open.value = false),
    toggle: () => (open.value = !open.value),
  }

  return () => overlay
}

export const usePalette = createOverlay()
export const useShortcutHelp = createOverlay()
export const useEveOnboarding = createOverlay()

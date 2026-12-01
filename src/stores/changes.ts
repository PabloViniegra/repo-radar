import { defineStore } from 'pinia'
import { ref } from 'vue'

const FLASH_CLEAR_MS = 1200

export const useChangesStore = defineStore('changes', () => {
  const changed = ref<Set<string>>(new Set())
  let clearTimer: ReturnType<typeof setTimeout> | null = null

  function flash(ids: Set<string>): void {
    if (clearTimer) clearTimeout(clearTimer)
    changed.value = ids
    clearTimer = ids.size ? setTimeout(() => (changed.value = new Set()), FLASH_CLEAR_MS) : null
  }

  return { changed, flash }
})

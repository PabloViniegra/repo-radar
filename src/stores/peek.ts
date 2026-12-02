import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { isSamePeekTarget, type PeekTarget } from '@/domain/peek'

export const usePeekStore = defineStore('peek', () => {
  const target = ref<PeekTarget | null>(null)
  const open = computed(() => target.value !== null)

  function toggle(next: PeekTarget): void {
    target.value = isSamePeekTarget(target.value, next) ? null : next
  }

  function close(): void {
    target.value = null
  }

  return {
    target,
    open,
    toggle,
    close,
  }
})

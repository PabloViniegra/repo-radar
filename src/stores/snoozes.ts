import { defineStore } from 'pinia'
import { ref, watch } from 'vue'
import { liveSnoozes, snoozeKey, type AttentionItem } from '@/domain/attention'

const KEY = 'repo-radar:snoozed:v1'

function load(): string[] {
  try {
    const raw = localStorage.getItem(KEY)

    // SAFETY: only this store writes KEY, serialising a string[]; malformed JSON falls back to [] in the catch.
    return raw ? JSON.parse(raw) as string[] : []
  } catch {
    return []
  }
}

export const useSnoozesStore = defineStore('snoozes', () => {
  const keys = ref<string[]>(load())

  function snooze(item: AttentionItem): void {
    keys.value = [...keys.value, snoozeKey(item)]
  }

  function unsnooze(item: AttentionItem): void {
    const key = snoozeKey(item)

    keys.value = keys.value.filter((k) => k !== key)
  }

  function restoreAll(): void {
    keys.value = []
  }

  function prune(items: AttentionItem[]): void {
    const live = liveSnoozes(items, keys.value)

    if (live.length !== keys.value.length) keys.value = live
  }

  watch(keys, (value) => {
    try {
      localStorage.setItem(KEY, JSON.stringify(value))
    } catch {
      return
    }
  })

  return { keys, snooze, unsnooze, restoreAll, prune }
})

import { defineStore } from 'pinia'
import { ref, watch } from 'vue'
import { liveSnoozes, snoozeKey, type AttentionItem } from '@/domain/attention'
import { isString } from '@/domain/guards'

const KEY = 'repo-radar:snoozed:v1'

export function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every(isString)
}

function load(): string[] {
  try {
    const raw = localStorage.getItem(KEY)

    if (!raw) return []

    const parsed: unknown = JSON.parse(raw)

    return isStringArray(parsed) ? parsed : []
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

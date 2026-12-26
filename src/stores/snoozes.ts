import { defineStore } from 'pinia'
import { ref, watch } from 'vue'
import { liveSnoozes, snoozeKey, type AttentionItem } from '@/domain/attention'
import { isString } from '@/domain/guards'
import { readStoredJson, writeStoredJson } from '@/platform/storage'

const KEY = 'repo-radar:snoozed:v1'

export function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every(isString)
}

export const useSnoozesStore = defineStore('snoozes', () => {
  const keys = ref(readStoredJson(KEY, isStringArray) ?? [])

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

  function prune(items: AttentionItem[], unknownRepos: readonly string[]): void {
    const live = liveSnoozes(items, keys.value, unknownRepos)

    if (live.length !== keys.value.length) keys.value = live
  }

  watch(keys, (value) => writeStoredJson(KEY, value))

  return { keys, snooze, unsnooze, restoreAll, prune }
})

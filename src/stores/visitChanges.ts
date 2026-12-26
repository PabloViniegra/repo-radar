import { defineStore } from 'pinia'
import { computed, shallowRef } from 'vue'
import { collectVisitChanges, type VisitChanges } from '@/domain/changes'
import { isPlainObject } from '@/domain/guards'
import type { DashboardSnapshot } from '@/domain/types'
import { readStoredJson, removeStoredByPrefix, writeStoredJson } from '@/platform/storage'

const KEY_PREFIX = 'repo-radar:visit-changes:v1:'

function storageKey(login: string): string {
  return `${KEY_PREFIX}${login.toLowerCase()}`
}

export function isVisitChanges(value: unknown): value is VisitChanges {
  return isPlainObject(value)
    && 'ci' in value && Array.isArray(value.ci)
    && 'events' in value && Array.isArray(value.events)
    && 'reviewIds' in value && (value.reviewIds === null || Array.isArray(value.reviewIds))
}

export const useVisitChangesStore = defineStore('visitChanges', () => {
  const state = shallowRef<VisitChanges | null>(null)
  const events = computed(() => state.value?.events ?? [])
  let login: string | null = null

  function persist(next: VisitChanges): void {
    if (!login) return

    state.value = next
    writeStoredJson(storageKey(login), next)
  }

  function observe(snapshot: DashboardSnapshot, at: string): void {
    if (login !== snapshot.viewer.login) {
      login = snapshot.viewer.login
      state.value = readStoredJson(storageKey(login), isVisitChanges) ?? null
    }

    persist(collectVisitChanges(state.value, snapshot, at))
  }

  function markSeen(): void {
    if (state.value) persist({ ...state.value, events: [] })
  }

  function reset(): void {
    login = null
    state.value = null
  }

  function forget(): void {
    reset()
    removeStoredByPrefix(KEY_PREFIX)
  }

  return { events, observe, markSeen, reset, forget }
})

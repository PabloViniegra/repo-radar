import { defineStore } from 'pinia'
import { computed, shallowRef } from 'vue'
import { collectVisitChanges, type VisitChanges } from '@/domain/changes'
import type { DashboardSnapshot } from '@/domain/types'

function storageKey(login: string): string {
  return `repo-radar:visit-changes:v1:${login.toLowerCase()}`
}

export function isVisitChanges(value: unknown): value is VisitChanges {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false

  if (!('ci' in value) || !Array.isArray(value.ci)) return false

  if (!('events' in value) || !Array.isArray(value.events)) return false

  if (!('reviewIds' in value) || (value.reviewIds !== null && !Array.isArray(value.reviewIds))) return false

  return true
}

function load(login: string): VisitChanges | null {
  try {
    const raw = localStorage.getItem(storageKey(login))

    if (!raw) return null

    const parsed: unknown = JSON.parse(raw)

    return isVisitChanges(parsed) ? parsed : null
  } catch {
    return null
  }
}

export const useVisitChangesStore = defineStore('visitChanges', () => {
  const state = shallowRef<VisitChanges | null>(null)
  const events = computed(() => state.value?.events ?? [])
  let login: string | null = null

  function persist(next: VisitChanges): void {
    if (!login) return

    state.value = next

    try {
      localStorage.setItem(storageKey(login), JSON.stringify(next))
    } catch {
      return
    }
  }

  function observe(snapshot: DashboardSnapshot, at: string): void {
    if (login !== snapshot.viewer.login) {
      login = snapshot.viewer.login
      state.value = load(login)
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

  return { events, observe, markSeen, reset }
})

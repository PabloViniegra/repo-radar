import { defineStore } from 'pinia'
import { ref, watch } from 'vue'
import { nextScope, type RepoScope, type RepoSort } from '@/domain/repos'

const ATTENTION_SKELETON_KEY = 'repo-radar:attention-skeleton:v1'

interface AttentionSkeleton {
  rows: number
  height: number
}

const DEFAULT_ATTENTION_SKELETON: AttentionSkeleton = { rows: 3, height: 0 }

function loadAttentionSkeleton(): AttentionSkeleton {
  try {
    const raw = localStorage.getItem(ATTENTION_SKELETON_KEY)

    // SAFETY: only this store writes the key, serialising an AttentionSkeleton; malformed JSON falls back to the default in the catch.
    return raw ? { ...DEFAULT_ATTENTION_SKELETON, ...(JSON.parse(raw) as Partial<AttentionSkeleton>) } : DEFAULT_ATTENTION_SKELETON
  } catch {
    return DEFAULT_ATTENTION_SKELETON
  }
}

export const useOverviewStore = defineStore('overview', () => {
  const scope = ref<RepoScope>('all')
  const sort = ref<RepoSort>('health')
  const filter = ref('')
  // The query cache starts empty on every launch, so the skeleton reuses the last attention panel size to keep the sections below in place.
  const attentionSkeleton = ref(loadAttentionSkeleton())

  function cycleScope(): void {
    scope.value = nextScope(scope.value)
  }

  function rememberAttentionSize(rows: number, height: number): void {
    attentionSkeleton.value = { rows: Math.max(1, rows), height }
  }

  watch(attentionSkeleton, (value) => {
    try {
      localStorage.setItem(ATTENTION_SKELETON_KEY, JSON.stringify(value))
    } catch {
      return
    }
  })

  return { scope, sort, filter, attentionSkeleton, cycleScope, rememberAttentionSize }
})

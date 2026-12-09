import { defineStore } from 'pinia'
import { ref, watch } from 'vue'
import { nextScope, type RepoScope, type RepoSort } from '@/domain/repos'
import { readStoredJson } from '@/platform/storage'

const ATTENTION_SKELETON_KEY = 'repo-radar:attention-skeleton:v1'

interface AttentionSkeleton {
  rows: number
  height: number
}

const DEFAULT_ATTENTION_SKELETON: AttentionSkeleton = { rows: 3, height: 0 }

export function isAttentionSkeletonPatch(value: unknown): value is Partial<AttentionSkeleton> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false

  const rowsValid = !('rows' in value) || (typeof value.rows === 'number' && Number.isFinite(value.rows))
  const heightValid = !('height' in value) || (typeof value.height === 'number' && Number.isFinite(value.height))

  return rowsValid && heightValid
}

function loadAttentionSkeleton(): AttentionSkeleton {
  const stored = readStoredJson(ATTENTION_SKELETON_KEY, isAttentionSkeletonPatch)

  return stored ? { ...DEFAULT_ATTENTION_SKELETON, ...stored } : DEFAULT_ATTENTION_SKELETON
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

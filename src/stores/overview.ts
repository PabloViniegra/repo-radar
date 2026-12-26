import { defineStore } from 'pinia'
import { ref, watch } from 'vue'
import { isFiniteNumber, isPlainObject } from '@/domain/guards'
import { nextScope, type RepoScope, type RepoSort } from '@/domain/repos'
import { readStoredJson, writeStoredJson } from '@/platform/storage'

const ATTENTION_SKELETON_KEY = 'repo-radar:attention-skeleton:v1'

interface AttentionSkeleton {
  rows: number
  height: number
}

const DEFAULT_ATTENTION_SKELETON: AttentionSkeleton = { rows: 3, height: 0 }

export function isAttentionSkeletonPatch(value: unknown): value is Partial<AttentionSkeleton> {
  if (!isPlainObject(value)) return false

  return (!('rows' in value) || isFiniteNumber(value.rows))
    && (!('height' in value) || isFiniteNumber(value.height))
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

  function forgetAttentionSize(): void {
    attentionSkeleton.value = DEFAULT_ATTENTION_SKELETON
  }

  watch(attentionSkeleton, (value) => writeStoredJson(ATTENTION_SKELETON_KEY, value))

  return { scope, sort, filter, attentionSkeleton, cycleScope, rememberAttentionSize, forgetAttentionSize }
})

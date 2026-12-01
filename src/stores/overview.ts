import { defineStore } from 'pinia'
import { ref } from 'vue'
import { nextScope, type RepoScope, type RepoSort } from '@/domain/repos'

export const useOverviewStore = defineStore('overview', () => {
  const scope = ref<RepoScope>('all')
  const sort = ref<RepoSort>('health')
  const filter = ref('')

  function cycleScope(): void {
    scope.value = nextScope(scope.value)
  }

  return { scope, sort, filter, cycleScope }
})

<script setup lang="ts">
import { computed } from 'vue'
import TabBar from '@/components/ui/TabBar.vue'
import SkeletonRows from '@/components/ui/SkeletonRows.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import ErrorBanner from '@/components/ui/ErrorBanner.vue'
import PullRequestRow from '@/components/domain/PullRequestRow.vue'
import { useDashboard } from '@/queries/useDashboard'
import { useRouteTab } from '@/composables/useRouteTab'

type Tab = 'review' | 'mine' | 'assigned'

const dashboard = useDashboard()
const tab = useRouteTab<Tab>(['review', 'mine', 'assigned'], () => (dashboard.reviewRequested.length ? 'review' : 'mine'), () => dashboard.loaded)

const tabs = computed(() => [
  { id: 'review' as const, label: 'Revisión pendiente', count: dashboard.reviewRequested.length, state: 'caution' as const },
  { id: 'mine' as const, label: 'Creados por mí', count: dashboard.myPrs.length },
  { id: 'assigned' as const, label: 'Asignados', count: dashboard.assignedPrs.length },
])

const list = computed(() => {
  const source = { review: dashboard.reviewRequested, mine: dashboard.myPrs, assigned: dashboard.assignedPrs }[tab.value]

  return [...source].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
})

const empty = computed(
  () =>
    ({
      review: { title: 'No hay revisiones pendientes', hint: 'Nadie está esperando tu revisión.' },
      mine: { title: 'No tienes pull requests abiertos', hint: 'Los pull requests que abras aparecerán aquí.' },
      assigned: { title: 'Nada asignado', hint: undefined },
    })[tab.value],
)
</script>

<template>
  <div class="page">
    <header class="page-header"><h1 class="t-headline-lg">Pull requests</h1></header>
    <ErrorBanner v-if="dashboard.snapshotError && (!dashboard.loaded || dashboard.snapshotError.kind !== 'offline')" :error="dashboard.snapshotError" @retry="dashboard.sync()" />
    <TabBar v-if="dashboard.loaded || !dashboard.snapshotError" v-model="tab" :tabs="tabs" panel-id="pulls-panel" />
    <div v-if="dashboard.loaded || !dashboard.snapshotError" id="pulls-panel" role="tabpanel" :aria-labelledby="`pulls-panel-tab-${tab}`">
      <SkeletonRows v-if="!dashboard.loaded" />
      <EmptyState v-else-if="!list.length" icon="git-pull-request" :title="empty.title" :hint="empty.hint" />
      <div v-else class="panel list">
        <PullRequestRow v-for="pr in list" :key="pr.id" :pr="pr" />
      </div>
    </div>
  </div>
</template>

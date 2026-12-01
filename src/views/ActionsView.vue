<script setup lang="ts">
import { computed } from 'vue'
import TabBar from '@/components/ui/TabBar.vue'
import SkeletonRows from '@/components/ui/SkeletonRows.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import ErrorBanner from '@/components/ui/ErrorBanner.vue'
import WorkflowRunRow from '@/components/domain/WorkflowRunRow.vue'
import { useDashboard } from '@/queries/useDashboard'
import { useSettingsStore } from '@/stores/settings'
import { useRouteTab } from '@/composables/useRouteTab'

type Tab = 'failing' | 'active' | 'recent'

const dashboard = useDashboard()
const settings = useSettingsStore()
const tab = useRouteTab<Tab>(['failing', 'active', 'recent'], () => (dashboard.failingRuns.length ? 'failing' : 'recent'), () => dashboard.runsLoaded)

const tabs = computed(() => [
  { id: 'failing' as const, label: 'Fallidas', count: dashboard.failingRuns.length, state: 'alert' as const },
  { id: 'active' as const, label: 'En curso', count: dashboard.activeRuns.length, state: 'caution' as const },
  { id: 'recent' as const, label: 'Recientes', count: dashboard.recentRuns.length },
])

const list = computed(
  () => ({ failing: dashboard.failingRuns, active: dashboard.activeRuns, recent: dashboard.recentRuns })[tab.value],
)
</script>

<template>
  <div class="page">
    <header class="page-header">
      <h1 class="t-headline-lg">Actions</h1>
      <p class="t-body-sm muted">
        Últimas ejecuciones de los repositorios consultados. Se priorizan los fijados y los de actividad más reciente. Límite configurado: {{ settings.actionsRepoLimit }}.
      </p>
    </header>
    <ErrorBanner v-if="dashboard.runsError && (!dashboard.runsLoaded || dashboard.runsError.kind !== 'offline')" :error="dashboard.runsError" @retry="dashboard.sync()" />
    <TabBar v-if="dashboard.runsLoaded || !dashboard.runsError" v-model="tab" :tabs="tabs" panel-id="actions-panel" />
    <div v-if="dashboard.runsLoaded || !dashboard.runsError" id="actions-panel" role="tabpanel" :aria-labelledby="`actions-panel-tab-${tab}`">
      <SkeletonRows v-if="!dashboard.runsLoaded" />
      <EmptyState
        v-else-if="!list.length"
        :icon="tab === 'failing' ? 'check-circle' : 'play'"
        :positive="tab === 'failing'"
        :title="tab === 'failing' ? 'Sin fallos en las ejecuciones consultadas' : tab === 'active' ? 'Nada en curso' : 'Sin ejecuciones recientes'"
      />
      <div v-else class="panel list" :data-defer-rows="list.length > 50 || undefined">
        <WorkflowRunRow v-for="run in list" :key="run.id" :run="run" />
      </div>
    </div>
  </div>
</template>

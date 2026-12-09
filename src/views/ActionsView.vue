<script setup lang="ts">
import { computed, ref } from 'vue'
import type { SyncError } from '@/domain/types'
import { clockTime } from '@/domain/time'
import { showsErrorBanner } from '@/domain/errors'
import { runHistories, runHistoryKey } from '@/domain/runs'
import { isNotableInsight } from '@/domain/ciInsights'
import TabBar from '@/components/ui/TabBar.vue'
import SkeletonRows from '@/components/ui/SkeletonRows.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import ErrorBanner from '@/components/ui/ErrorBanner.vue'
import WorkflowRunRow from '@/components/domain/WorkflowRunRow.vue'
import WorkflowInsightRow from '@/components/domain/WorkflowInsightRow.vue'
import { useDashboard } from '@/queries/useDashboard'
import { useSettingsStore } from '@/stores/settings'
import { useRouteTab } from '@/composables/useRouteTab'
import { WORKFLOW_RUNS_PER_REPO } from '@/services/github/api'

const TABS = ['failing', 'active', 'recent', 'trends'] as const

type Tab = (typeof TABS)[number]

const dashboard = useDashboard()
const settings = useSettingsStore()
const tab = useRouteTab<Tab>(TABS, () => (dashboard.failingRuns.length ? 'failing' : 'recent'), () => dashboard.runsLoaded && !dashboard.runsPrevious)
const coverage = computed(() => dashboard.runsCoverage)

const coverageError = computed<SyncError | null>(() => {
  const result = coverage.value

  if (!result || result.checked === result.total) return null

  return {
    kind: 'other',
    message: `Se pudieron consultar ${result.checked} de ${result.total} repositorios seleccionados para Actions.`,
  }
})

const previous = computed(() => dashboard.runsPrevious || !!dashboard.runsError)
const provisional = computed(() => previous.value || !!coverageError.value)
const repoCount = computed(() => coverage.value?.total ?? settings.actionsRepoLimit)

const tabs = computed(() => [
  { id: 'failing' as const, label: 'Fallidas', count: provisional.value ? undefined : dashboard.failingRuns.length, state: 'alert' as const },
  { id: 'active' as const, label: 'En curso', count: provisional.value ? undefined : dashboard.activeRuns.length, state: 'caution' as const },
  { id: 'recent' as const, label: 'Recientes', count: provisional.value ? undefined : dashboard.recentRuns.length },
  { id: 'trends' as const, label: 'Tendencias', count: provisional.value ? undefined : notable.value.length },
])

const histories = computed(() => runHistories(dashboard.runs))
const notable = computed(() => dashboard.workflowInsights.filter(isNotableInsight))
const stable = computed(() => dashboard.workflowInsights.filter((insight) => !isNotableInsight(insight)))
const showStable = ref(false)

const runList = computed(() => (tab.value === 'trends' ? [] : { failing: dashboard.failingRuns, active: dashboard.activeRuns, recent: dashboard.recentRuns }[tab.value]))
const listLength = computed(() => (tab.value === 'trends' ? dashboard.workflowInsights.length : runList.value.length))

const emptyTitle = computed(() => {
  if (previous.value) return 'Sin resultados en la consulta anterior'

  if (coverageError.value) return 'Sin resultados en los datos disponibles'

  return { failing: 'Sin fallos en las ejecuciones consultadas', active: 'Nada en curso', recent: 'Sin ejecuciones recientes', trends: 'Sin ejecuciones en la rama principal' }[tab.value]
})
</script>

<template>
  <div class="page">
    <header class="page-header">
      <h1 class="t-headline-lg">Actions</h1>
      <div class="t-body-sm muted">
        <p :class="$style.status" role="status">
          <template v-if="dashboard.runsSyncedAt">{{ previous ? 'Datos de la consulta anterior' : 'Última consulta de Actions' }} · {{ clockTime(dashboard.runsSyncedAt) }} · {{ repoCount }} {{ repoCount === 1 ? 'repo' : 'repos' }}, hasta {{ WORKFLOW_RUNS_PER_REPO }} ejecuciones cada uno.</template>
          <template v-if="dashboard.runsUpdating"> Actualizando ejecuciones…</template>
        </p>
      </div>
    </header>
    <ErrorBanner v-if="showsErrorBanner(dashboard.runsError, dashboard.runsLoaded)" :error="dashboard.runsError" @retry="dashboard.sync()" />
    <ErrorBanner v-else-if="coverageError" :error="coverageError" @retry="dashboard.sync()" />
    <TabBar v-if="dashboard.runsLoaded || !dashboard.runsError" v-model="tab" :tabs="tabs" panel-id="actions-panel" />
    <div v-if="dashboard.runsLoaded || !dashboard.runsError" id="actions-panel" role="tabpanel" :aria-labelledby="`actions-panel-tab-${tab}`">
      <SkeletonRows v-if="!dashboard.runsLoaded" />
      <EmptyState
        v-else-if="!listLength"
        :icon="provisional ? 'alert' : tab === 'failing' ? 'check-circle' : 'play'"
        :positive="!provisional && tab === 'failing'"
        :title="emptyTitle"
      />
      <template v-else-if="tab === 'trends'">
        <div v-if="notable.length" class="panel list" :data-defer-rows="notable.length > 50 || undefined">
          <WorkflowInsightRow v-for="insight in notable" :key="insight.key" :insight="insight" />
        </div>
        <p v-if="stable.length" class="t-body-sm muted" :class="$style.stable">
          {{ notable.length ? '' : 'Ningún workflow en rojo, inestable ni con cambios de duración. ' }}{{ stable.length }} {{ stable.length === 1 ? 'workflow estable' : 'workflows estables' }}.
          <button type="button" :class="$style.toggle" :aria-expanded="showStable" aria-controls="actions-stable" @click="showStable = !showStable">{{ showStable ? 'Ocultar' : 'Mostrar' }}</button>
        </p>
        <div v-if="showStable && stable.length" id="actions-stable" class="panel list" :data-defer-rows="stable.length > 50 || undefined">
          <WorkflowInsightRow v-for="insight in stable" :key="insight.key" :insight="insight" />
        </div>
      </template>
      <div v-else class="panel list" :data-defer-rows="listLength > 50 || undefined">
        <WorkflowRunRow v-for="run in runList" :key="run.id" :run="run" :history="histories.get(runHistoryKey(run))" />
      </div>
    </div>
  </div>
</template>

<style module>
.stable {
  margin-block: var(--space-3);
}
.toggle {
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--color-text);
  font-weight: var(--type-body-medium-weight);
  text-decoration: underline;
  text-underline-offset: 3px;
}
/* Reserved before the first Actions query so its text does not push the tabs and list down. */
.status {
  min-height: var(--type-body-sm-line);
}
</style>

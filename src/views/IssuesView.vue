<script setup lang="ts">
import { computed } from 'vue'
import TabBar from '@/components/ui/TabBar.vue'
import SkeletonRows from '@/components/ui/SkeletonRows.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import ErrorBanner from '@/components/ui/ErrorBanner.vue'
import IssueRow from '@/components/domain/IssueRow.vue'
import { useDashboard } from '@/queries/useDashboard'
import { useRouteTab } from '@/composables/useRouteTab'
import { describeCoverage } from '@/domain/coverage'
import { showsErrorBanner } from '@/domain/errors'

const TABS = ['assigned', 'mine', 'repos'] as const

type Tab = (typeof TABS)[number]

const scopes = { assigned: 'assignedIssues', mine: 'myIssues', repos: 'repoIssues' } as const

const dashboard = useDashboard()
const tab = useRouteTab<Tab>(TABS, () => 'assigned')
const coverage = computed(() => describeCoverage(dashboard.coverage, [scopes[tab.value]]))

const tabLoaded = computed(() => (tab.value === 'assigned' ? dashboard.loaded : dashboard.secondaryIssuesLoaded))
const tabError = computed(() => (tab.value === 'assigned' ? dashboard.snapshotError : dashboard.secondaryIssuesError ?? dashboard.snapshotError))

const tabs = computed(() => [
  { id: 'assigned' as const, label: 'Asignados a mí', count: dashboard.coverage.assignedIssues ? undefined : dashboard.assignedIssues.length },
  { id: 'mine' as const, label: 'Creados por mí', count: !dashboard.secondaryIssuesLoaded || dashboard.coverage.myIssues ? undefined : dashboard.myIssues.length },
  { id: 'repos' as const, label: 'En mis repositorios', count: !dashboard.secondaryIssuesLoaded || dashboard.coverage.repoIssues ? undefined : dashboard.repoIssues.length },
])

const list = computed(() => {
  const source = { assigned: dashboard.assignedIssues, mine: dashboard.myIssues, repos: dashboard.repoIssues }[tab.value]

  return [...source].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
})
</script>

<template>
  <div class="page">
    <header class="page-header"><h1 class="t-headline-lg">Issues</h1></header>
    <ErrorBanner v-if="showsErrorBanner(tabError, tabLoaded)" :error="tabError" @retry="dashboard.sync()" />
    <TabBar v-if="dashboard.loaded || !dashboard.snapshotError" v-model="tab" :tabs="tabs" panel-id="issues-panel" />
    <div v-if="dashboard.loaded || !dashboard.snapshotError" id="issues-panel" role="tabpanel" :aria-labelledby="`issues-panel-tab-${tab}`">
      <ErrorBanner v-if="coverage.error" :error="coverage.error" @retry="dashboard.sync()" />
      <p v-if="coverage.limit" class="t-body-sm muted">{{ coverage.limit }}</p>
      <SkeletonRows v-if="!tabLoaded && !tabError" />
      <EmptyState v-else-if="tabLoaded && !list.length" icon="issue-opened" :title="coverage.error || coverage.limit ? 'Sin issues en los datos disponibles' : 'No hay issues abiertos'" />
      <div v-else-if="list.length" class="panel list">
        <IssueRow v-for="issue in list" :key="issue.id" :issue="issue" />
      </div>
    </div>
  </div>
</template>

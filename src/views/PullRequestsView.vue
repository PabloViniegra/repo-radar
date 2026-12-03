<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import CounterPill from '@/components/ui/CounterPill.vue'
import TabBar from '@/components/ui/TabBar.vue'
import SkeletonRows from '@/components/ui/SkeletonRows.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import ErrorBanner from '@/components/ui/ErrorBanner.vue'
import PullRequestRow from '@/components/domain/PullRequestRow.vue'
import { filterBotPrs, partitionBotPrs } from '@/domain/prs'
import { useDashboard } from '@/queries/useDashboard'
import { useRouteTab } from '@/composables/useRouteTab'
import { useSettingsStore } from '@/stores/settings'
import { describeCoverage } from '@/domain/coverage'
import type { DashboardScope } from '@/domain/types'

type Tab = 'review' | 'mine' | 'assigned' | 'yours'

const scopes: Record<Tab, DashboardScope[]> = {
  review: ['reviewRequested'],
  mine: ['myPrs'],
  assigned: ['assignedPrs'],
  yours: ['myPrs', 'assignedPrs'],
}

const dashboard = useDashboard()
const settings = useSettingsStore()
const botsExpanded = ref(false)
const tab = useRouteTab<Tab>(['review', 'mine', 'assigned', 'yours'], () => (dashboard.visibleReviewRequested.length || dashboard.coverage.reviewRequested ? 'review' : 'mine'), () => dashboard.loaded)
const coverage = computed(() => describeCoverage(dashboard.coverage, scopes[tab.value]))

const tabs = computed(() => [
  { id: 'review' as const, label: 'Revisión pendiente', count: dashboard.coverage.reviewRequested ? undefined : dashboard.visibleReviewRequested.length, state: 'caution' as const },
  { id: 'mine' as const, label: 'Creados por mí', count: dashboard.coverage.myPrs ? undefined : filterBotPrs(dashboard.myPrs, settings.showBotPrs).length },
  { id: 'assigned' as const, label: 'Asignados', count: dashboard.coverage.assignedPrs ? undefined : filterBotPrs(dashboard.assignedPrs, settings.showBotPrs).length },
  { id: 'yours' as const, label: 'Tuyos y asignados', count: dashboard.personalPrsIncomplete ? undefined : dashboard.personalPrCount },
])

const sorted = computed(() => {
  const source = { review: dashboard.reviewRequested, mine: dashboard.myPrs, assigned: dashboard.assignedPrs, yours: dashboard.personalPrs }[tab.value]

  return [...source].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
})

const grouped = computed(() => (settings.showBotPrs ? { human: sorted.value, bots: [] } : partitionBotPrs(sorted.value)))

const empty = computed(
  () =>
    ({
      review: { title: 'No hay revisiones pendientes', hint: 'Nadie está esperando tu revisión.' },
      mine: { title: 'No tienes pull requests abiertos', hint: 'Los pull requests que abras aparecerán aquí.' },
      assigned: { title: 'Nada asignado', hint: undefined },
      yours: { title: 'Sin PRs abiertos creados por ti o asignados', hint: undefined },
    })[tab.value],
)

watch(tab, () => {
  botsExpanded.value = false
})
</script>

<template>
  <div class="page">
    <header class="page-header"><h1 class="t-headline-lg">Pull requests</h1></header>
    <ErrorBanner v-if="dashboard.snapshotError && (!dashboard.loaded || dashboard.snapshotError.kind !== 'offline')" :error="dashboard.snapshotError" @retry="dashboard.sync()" />
    <TabBar v-if="dashboard.loaded || !dashboard.snapshotError" v-model="tab" :tabs="tabs" panel-id="pulls-panel" />
    <div v-if="dashboard.loaded || !dashboard.snapshotError" id="pulls-panel" role="tabpanel" :aria-labelledby="`pulls-panel-tab-${tab}`">
      <ErrorBanner v-if="coverage.error" :error="coverage.error" @retry="dashboard.sync()" />
      <p v-if="coverage.limit" class="t-body-sm muted">{{ coverage.limit }}</p>
      <SkeletonRows v-if="!dashboard.loaded" />
      <template v-else>
        <div v-if="grouped.human.length" class="panel list">
          <PullRequestRow v-for="pr in grouped.human" :key="pr.id" :pr="pr" />
        </div>
        <EmptyState v-else-if="coverage.error || coverage.limit" icon="git-pull-request" title="Sin PRs en los datos disponibles" />
        <EmptyState v-else-if="!grouped.bots.length" icon="git-pull-request" :title="empty.title" :hint="empty.hint" />

        <section v-if="grouped.bots.length" :class="$style.bots">
          <button
            type="button"
            class="t-body-sm"
            :class="$style['bots-toggle']"
            :aria-expanded="botsExpanded"
            @click="botsExpanded = !botsExpanded"
          >
            <AppIcon name="chevron-down" :size="14" :class="[$style.chevron, { [$style['chevron--open']]: botsExpanded }]" />
            <span>PRs de bots</span>
            <CounterPill :value="grouped.bots.length" />
          </button>
          <div v-if="botsExpanded" class="panel list">
            <PullRequestRow v-for="pr in grouped.bots" :key="pr.id" :pr="pr" />
          </div>
        </section>
      </template>
    </div>
  </div>
</template>

<style module>
.bots {
  margin-top: var(--space-4);
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}
.bots-toggle {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  align-self: flex-start;
  padding: var(--space-1) var(--space-2);
  border: 0;
  border-radius: var(--radius-md);
  background: transparent;
  color: var(--color-text-muted);
}
.bots-toggle:hover {
  background: var(--color-surface-raised);
  color: var(--color-text);
}
.chevron {
  transform: rotate(-90deg);
}
.chevron--open {
  transform: rotate(0deg);
}
</style>

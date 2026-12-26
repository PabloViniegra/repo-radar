<script setup lang="ts">
import { computed, ref } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import SegmentedControl from '@/components/ui/SegmentedControl.vue'
import SkeletonRows from '@/components/ui/SkeletonRows.vue'
import ErrorBanner from '@/components/ui/ErrorBanner.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import PullRequestRow from '@/components/domain/PullRequestRow.vue'
import IssueRow from '@/components/domain/IssueRow.vue'
import InsightRow from '@/components/domain/InsightRow.vue'
import WorkflowInsightRow from '@/components/domain/WorkflowInsightRow.vue'
import { useDashboard } from '@/queries/useDashboard'
import { useActivityQuery } from '@/queries/github'
import { useNow } from '@/composables/useNow'
import { toSyncError } from '@/services/github/client'
import { describeSyncError, showsErrorBanner } from '@/domain/errors'
import { activitySince, activitySummary, ciBreakages, ciRecoveries, type ActivityPeriod } from '@/domain/activity'
import type { StateMeta } from '@/domain/state'
import { relativeTime } from '@/domain/time'
import type { SegmentedOption, SyncError } from '@/domain/types'

const PERIODS: SegmentedOption<ActivityPeriod>[] = [
  { id: 'day', label: 'Hoy' },
  { id: 'week', label: '7 días' },
]

const RECOVERED_META: StateMeta = { state: 'ok', icon: 'check-circle-fill', label: 'Recuperado' }

const dashboard = useDashboard()
const now = useNow()
const period = ref<ActivityPeriod>('day')
const since = computed(() => activitySince(period.value, new Date(now.value)))
const query = useActivityQuery(since)

const report = computed(() => query.data.value)
const error = computed(() => (query.error.value ? describeSyncError(toSyncError(query.error.value)) : null))
const incompleteError: SyncError = { kind: 'other', message: 'GitHub devolvió la actividad incompleta. Puede faltar algo en esta vista.' }
const recoveries = computed(() => ciRecoveries(dashboard.runs, since.value))
const breakages = computed(() => ciBreakages(dashboard.workflowInsights, since.value))
const summary = computed(() => (report.value ? activitySummary(report.value.totals, recoveries.value.length, breakages.value.length) : ''))

const groups = computed(() => {
  const data = report.value

  if (!data) return []

  return ([
    { id: 'broken', label: 'Workflows en rojo', icon: 'x-circle-fill', tone: 'alert', listed: breakages.value.length, total: breakages.value.length },
    { id: 'recovered', label: 'Workflows recuperados', icon: 'check-circle-fill', tone: 'ok', listed: recoveries.value.length, total: recoveries.value.length },
    { id: 'merged', label: 'PRs fusionados', icon: 'git-merge', tone: 'done', listed: data.merged.length, total: data.totals.merged },
    { id: 'opened', label: 'PRs abiertos', icon: 'git-pull-request', tone: 'ok', listed: data.opened.length, total: data.totals.opened },
    { id: 'closedIssues', label: 'Issues cerrados', icon: 'issue-closed', tone: 'done', listed: data.closedIssues.length, total: data.totals.closedIssues },
  ] as const).filter(group => group.listed > 0 || group.total > 0)
})

// The previous period's empty result says nothing about the one being loaded.
const loadingEmpty = computed(() => (report.value ? query.isPlaceholderData.value && !groups.value.length : !error.value))

function jumpTo(id: string) {
  const heading = document.getElementById(id)

  heading?.focus({ preventScroll: true })
  heading?.scrollIntoView({ block: 'start' })
}
</script>

<template>
  <div class="page">
    <header class="page-header" :class="$style.header">
      <h1 class="t-headline-lg">Actividad</h1>
      <SegmentedControl v-model="period" :options="PERIODS" label="Periodo" />
    </header>
    <ErrorBanner v-if="showsErrorBanner(error, !!report)" :error="error" @retry="query.refetch()" />
    <ErrorBanner v-else-if="report?.incomplete" :error="incompleteError" @retry="query.refetch()" />
    <SkeletonRows v-if="loadingEmpty" />
    <EmptyState v-else-if="report && !groups.length && !report.incomplete" icon="inbox" :title="period === 'day' ? 'Sin actividad hoy' : 'Sin actividad en los últimos 7 días'" />
    <template v-else-if="report && groups.length">
      <nav v-if="groups.length > 1" :class="$style.index" :aria-label="summary">
        <button
          v-for="group in groups"
          :key="group.id"
          :class="$style.jump"
          :data-tone="group.tone"
          :aria-label="`Ir a ${group.label} (${group.total})`"
          :aria-controls="group.id"
          @click="jumpTo(group.id)"
        >
          <AppIcon :name="group.icon" :size="20" />
          <span class="t-display">{{ group.total }}</span>
          <span class="t-body-sm muted">{{ group.label }}</span>
        </button>
      </nav>
      <section v-for="group in groups" :key="group.id" :class="$style.group" :data-tone="group.tone">
        <h2 :id="group.id" tabindex="-1" class="t-headline-md" :class="$style.heading">
          <span :class="$style.marker"><AppIcon :name="group.icon" :size="18" /></span>
          {{ group.label }}
          <span class="t-mono muted" :class="$style.count">
            {{ group.total > group.listed ? `${group.listed} de ${group.total}` : group.total }}
          </span>
        </h2>
        <div class="panel list">
          <p v-if="!group.listed" class="row t-body-sm muted">GitHub no ha devuelto los detalles de esta actividad.</p>
          <template v-else-if="group.id === 'broken'">
            <WorkflowInsightRow v-for="insight in breakages" :key="insight.key" :insight="insight" />
          </template>
          <template v-else-if="group.id === 'recovered'">
            <InsightRow v-for="fix in recoveries" :key="fix.key" :href="fix.url" :meta="RECOVERED_META" :repo="fix.repo">
              <span class="subtle truncate">{{ fix.name }} · verde de nuevo {{ relativeTime(fix.fixedAt, now) }}</span>
            </InsightRow>
          </template>
          <template v-else-if="group.id === 'closedIssues'">
            <IssueRow v-for="issue in report.closedIssues" :key="issue.id" :issue="issue" />
          </template>
          <template v-else>
            <PullRequestRow v-for="pr in report[group.id]" :key="pr.id" :pr="pr" />
          </template>
        </div>
      </section>
    </template>
  </div>
</template>

<style module>
.header {
  align-items: center;
  justify-content: space-between;
}
.index {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-1);
  margin-bottom: var(--space-6);
  padding: var(--space-1);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
}
.jump,
.group {
  --tone: var(--color-state-done);
  --tint: var(--color-state-done-container);
}
.jump[data-tone='alert'],
.group[data-tone='alert'] {
  --tone: var(--color-state-alert);
  --tint: var(--color-state-alert-container);
}
.jump[data-tone='ok'],
.group[data-tone='ok'] {
  --tone: var(--color-state-ok);
  --tint: var(--color-state-ok-container);
}
.jump {
  display: grid;
  grid-template-columns: auto 1fr;
  align-items: center;
  column-gap: var(--space-2);
  flex: 1 1 auto;
  padding: var(--space-2) var(--space-3);
  border: 0;
  border-radius: var(--radius-md);
  text-align: left;
  background: transparent;
  font-variant-numeric: tabular-nums;
}
.jump > :first-child {
  color: var(--tone);
}
.jump > :last-child {
  grid-column: 1 / -1;
}
.jump:hover,
.jump:focus-visible {
  background: var(--color-surface-raised);
}
.group {
  position: relative;
  padding-left: var(--space-12);
}
.group:not(:last-child) {
  padding-bottom: var(--space-6);
}
.group:not(:last-child)::before {
  content: '';
  position: absolute;
  left: var(--space-4);
  top: var(--space-10);
  bottom: var(--space-2);
  width: 1px;
  background: var(--color-border-strong);
}
.heading {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  margin-bottom: var(--space-2);
  scroll-margin-top: var(--space-4);
  border-radius: var(--radius-sm);
}
.marker {
  display: grid;
  place-items: center;
  width: var(--space-8);
  height: var(--space-8);
  margin-left: calc(-1 * var(--space-12));
  margin-right: var(--space-1);
  border-radius: var(--radius-full);
  color: var(--tone);
  background: var(--tint);
}
.count {
  padding: 2px var(--space-2);
  border-radius: var(--radius-sm);
  background: var(--color-surface-raised);
}
</style>

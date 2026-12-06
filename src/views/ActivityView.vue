<script setup lang="ts">
import { computed, ref } from 'vue'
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
import { describeSyncError } from '@/domain/errors'
import { activitySince, activitySummary, ciBreakages, ciRecoveries, type ActivityPeriod } from '@/domain/activity'
import type { StateMeta } from '@/domain/state'
import { relativeTime } from '@/domain/time'
import type { SegmentedOption } from '@/domain/types'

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
const recoveries = computed(() => ciRecoveries(dashboard.runs, since.value))
const breakages = computed(() => ciBreakages(dashboard.workflowInsights, since.value))
const summary = computed(() => (report.value ? activitySummary(report.value.totals, recoveries.value.length, breakages.value.length) : ''))
const redNow = computed(() => dashboard.workflowInsights.filter((insight) => insight.streak).length)

const pending = computed(() =>
  [
    `${dashboard.visibleReviewRequested.length} ${dashboard.visibleReviewRequested.length === 1 ? 'revisión pendiente' : 'revisiones pendientes'}`,
    `${redNow.value} ${redNow.value === 1 ? 'workflow en rojo' : 'workflows en rojo'}`,
    `${dashboard.securityFindings.length} ${dashboard.securityFindings.length === 1 ? 'repo con alertas' : 'repos con alertas'}`,
  ].join(' · '),
)

const hasContent = computed(
  () => !!report.value && (report.value.merged.length + report.value.opened.length + report.value.closedIssues.length + recoveries.value.length + breakages.value.length > 0),
)

function shown(listed: number, total: number): string {
  return total > listed ? `${listed} de ${total}` : String(total)
}
</script>

<template>
  <div class="page">
    <header class="page-header" :class="$style.header">
      <h1 class="t-headline-lg">Actividad</h1>
      <SegmentedControl v-model="period" :options="PERIODS" label="Periodo" />
    </header>
    <ErrorBanner v-if="error" :error="error" @retry="query.refetch()" />
    <p class="t-body-sm muted" role="status" :class="$style.status">
      <template v-if="report">{{ summary }}.</template>
      <template v-if="dashboard.loaded"> Pendiente ahora: {{ pending }}.</template>
    </p>
    <SkeletonRows v-if="!report && !error" />
    <EmptyState v-else-if="report && !hasContent" icon="inbox" :title="period === 'day' ? 'Sin actividad hoy' : 'Sin actividad en los últimos 7 días'" />
    <template v-else-if="report">
      <section v-if="report.merged.length" class="section">
        <h2 class="t-headline-md section-header">PRs fusionados · {{ shown(report.merged.length, report.totals.merged) }}</h2>
        <div class="panel list"><PullRequestRow v-for="pr in report.merged" :key="pr.id" :pr="pr" /></div>
      </section>
      <section v-if="report.opened.length" class="section">
        <h2 class="t-headline-md section-header">PRs abiertos · {{ shown(report.opened.length, report.totals.opened) }}</h2>
        <div class="panel list"><PullRequestRow v-for="pr in report.opened" :key="pr.id" :pr="pr" /></div>
      </section>
      <section v-if="report.closedIssues.length" class="section">
        <h2 class="t-headline-md section-header">Issues cerrados · {{ shown(report.closedIssues.length, report.totals.closedIssues) }}</h2>
        <div class="panel list"><IssueRow v-for="issue in report.closedIssues" :key="issue.id" :issue="issue" /></div>
      </section>
      <section v-if="breakages.length" class="section">
        <h2 class="t-headline-md section-header">Workflows rotos · {{ breakages.length }}</h2>
        <div class="panel list"><WorkflowInsightRow v-for="insight in breakages" :key="insight.key" :insight="insight" /></div>
      </section>
      <section v-if="recoveries.length" class="section">
        <h2 class="t-headline-md section-header">Workflows recuperados · {{ recoveries.length }}</h2>
        <div class="panel list">
          <InsightRow v-for="fix in recoveries" :key="fix.key" :href="fix.url" :meta="RECOVERED_META" :title="fix.name" :repo="fix.repo">
            <span class="subtle truncate">Verde de nuevo {{ relativeTime(fix.fixedAt, now) }}</span>
          </InsightRow>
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
/* Reserved so the summary arriving after the search does not push the lists down. */
.status {
  min-height: var(--type-body-sm-line);
  margin-bottom: var(--space-4);
}
</style>

<script setup lang="ts">
import { computed } from 'vue'
import TabBar from '@/components/ui/TabBar.vue'
import SkeletonRows from '@/components/ui/SkeletonRows.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import ErrorBanner from '@/components/ui/ErrorBanner.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import HealthSection from '@/components/domain/HealthSection.vue'
import InsightRow from '@/components/domain/InsightRow.vue'
import { useDashboard } from '@/queries/useDashboard'
import { useRouteTab } from '@/composables/useRouteTab'
import { useNow } from '@/composables/useNow'
import { describeCoverage } from '@/domain/coverage'
import { showsErrorBanner } from '@/domain/errors'
import { ABANDONED_DAYS, abandonedRepos, abandonedText, checklistMeta, isUrgentFinding, repoChecklists, securityMeta, securityText, securityUrl } from '@/domain/health'
import type { StateMeta } from '@/domain/state'
import { openExternal } from '@/platform/tauri'

const TABS = ['security', 'checklist', 'abandoned'] as const

type Tab = (typeof TABS)[number]

const ABANDONED_META: StateMeta = { state: 'idle', icon: 'repo', label: 'Para archivar' }

const dashboard = useDashboard()
const now = useNow()
const tab = useRouteTab<Tab>(TABS, () => 'security')

const checklists = computed(() => repoChecklists(dashboard.visibleRepos, dashboard.repoInsights))
const incomplete = computed(() => checklists.value.filter((c) => c.missing.length))
const abandoned = computed(() => (dashboard.viewer ? abandonedRepos(dashboard.visibleRepos, dashboard.viewer.login, now.value) : []))
const coverage = computed(() => describeCoverage(dashboard.coverage, ['repos']))
const unreadable = computed(() => dashboard.repoInsights.filter((insight) => insight.dependabot === null).length)

const securityGroups = computed(() => [
  { label: 'Repositorios con alertas urgentes', icon: 'shield-warning', tone: 'alert', rows: dashboard.securityFindings.filter(isUrgentFinding) },
  { label: 'Repositorios con otras alertas', icon: 'shield', tone: 'caution', rows: dashboard.securityFindings.filter(f => !isUrgentFinding(f)) },
] as const)

const checklistGroups = computed(() => [
  { label: 'Requisitos pendientes', icon: 'repo', rows: incomplete.value },
  { label: 'Requisitos completos', icon: 'check-circle', rows: checklists.value.filter(entry => !entry.missing.length) },
] as const)

const archiveGroups = computed(() => [
  { label: 'Con issues o PRs abiertos', icon: 'comment-discussion', rows: abandoned.value.filter(repo => repo.openIssues || repo.openPrs) },
  { label: 'Sin issues ni PRs abiertos', icon: 'archive', rows: abandoned.value.filter(repo => !repo.openIssues && !repo.openPrs) },
] as const)

const tabs = computed(() => [
  { id: 'security' as const, label: 'Seguridad', count: dashboard.insightsLoaded ? dashboard.securityFindings.length : undefined },
  { id: 'checklist' as const, label: 'Requisitos', count: dashboard.insightsLoaded ? incomplete.value.length : undefined },
  { id: 'abandoned' as const, label: 'Para archivar', count: dashboard.loaded && !dashboard.coverage.repos ? abandoned.value.length : undefined },
])

const loading = computed(() => (tab.value === 'abandoned' ? !dashboard.loaded : !dashboard.insightsLoaded))

const empty = computed(() => {
  if (tab.value === 'security') {
    if (dashboard.securityFindings.length) return null

    return unreadable.value ? 'Sin alertas abiertas en los repos que se pueden leer' : 'Sin alertas abiertas en los repos consultados'
  }

  if (tab.value === 'checklist') return checklists.value.length ? null : 'Sin repositorios que revisar'

  if (abandoned.value.length) return null

  return dashboard.coverage.repos ? 'Ningún repo para archivar entre los consultados' : `Todos tus repos tienen pushes en los últimos ${ABANDONED_DAYS} días`
})

const emptyPositive = computed(() => (tab.value === 'security' ? !unreadable.value && !dashboard.insightsError && !dashboard.coverage.repos : tab.value === 'checklist'))

</script>

<template>
  <div class="page">
    <header class="page-header" :class="$style.header">
      <h1 class="t-headline-lg">Salud</h1>
      <TabBar v-model="tab" :tabs="tabs" panel-id="health-panel" />
    </header>
    <ErrorBanner v-if="tab !== 'abandoned' && showsErrorBanner(dashboard.insightsError, dashboard.insightsLoaded)" :error="dashboard.insightsError" @retry="dashboard.sync()" />
    <ErrorBanner v-else-if="coverage.error" :error="coverage.error" @retry="dashboard.sync()" />
    <div id="health-panel" role="tabpanel" :aria-labelledby="`health-panel-tab-${tab}`">
      <p v-if="coverage.limit" class="t-body-sm muted" :class="$style.note">{{ coverage.limit }}</p>
      <div v-if="tab === 'security' && unreadable" :class="$style.notice">
        <AppIcon name="lock" :size="18" />
        <p class="t-body-sm">
          GitHub no permite leer las alertas de Dependabot en {{ unreadable }} {{ unreadable === 1 ? 'repositorio' : 'repositorios' }}.
          <span class="muted">Solo se buscan secretos en repositorios públicos que administras.</span>
        </p>
      </div>
      <p v-if="tab === 'checklist'" class="t-body-sm muted" :class="$style.note">
        Se revisan README, licencia, descripción, topics y workflows en <code class="t-mono">.github/workflows</code>. En repositorios que administras también se comprueba si hay reglas activas que protejan la rama principal.
      </p>
      <p v-if="tab === 'abandoned' && abandoned.length" class="t-body-sm muted" :class="$style.note">
        Repositorios propios sin pushes o con más de {{ ABANDONED_DAYS }} días desde el último push.
      </p>
      <SkeletonRows v-if="loading" />
      <EmptyState v-else-if="empty" :icon="emptyPositive ? 'check-circle' : tab === 'security' ? 'shield' : 'repo'" :positive="emptyPositive" :title="empty" />
      <template v-else-if="tab === 'security'">
        <HealthSection
          v-for="group in securityGroups"
          :key="group.label"
          :label="group.label"
          :icon="group.icon"
          :tone="group.tone"
          :count="group.rows.length"
        >
          <InsightRow
            v-for="finding in group.rows"
            :key="finding.nameWithOwner"
            :href="securityUrl(finding)"
            :meta="securityMeta(finding)"
            :repo="finding.nameWithOwner"
          >
            <span class="muted truncate">{{ securityText(finding) }}</span>
          </InsightRow>
        </HealthSection>
      </template>
      <template v-else-if="tab === 'checklist'">
        <HealthSection v-for="group in checklistGroups" :key="group.label" :label="group.label" :icon="group.icon" :count="group.rows.length">
          <InsightRow v-for="entry in group.rows" :key="entry.repo.id" :href="entry.repo.url" :meta="checklistMeta(entry.items)" :repo="entry.repo.nameWithOwner">
            <span class="muted truncate">{{ entry.missing.length ? `Falta: ${entry.missing.join(', ')}` : 'Completo' }}</span>
            <template #aside>
              <span :class="$style.meter" aria-hidden="true">
                <span v-for="step in entry.score.total" :key="step" :data-passed="step <= entry.score.passed" />
              </span>
              <span class="t-mono" :class="$style.score">{{ entry.score.passed }}/{{ entry.score.total }}</span>
            </template>
          </InsightRow>
        </HealthSection>
      </template>
      <template v-else>
        <HealthSection v-for="group in archiveGroups" :key="group.label" :label="group.label" :icon="group.icon" :count="group.rows.length">
          <InsightRow v-for="repo in group.rows" :key="repo.id" :href="repo.url" :meta="ABANDONED_META" :repo="repo.nameWithOwner">
            <span class="muted truncate">{{ abandonedText(repo, now) }}</span>
            <template #actions>
              <AppButton size="sm" variant="ghost" icon="link-external" hint="Abre los ajustes del repositorio en GitHub, donde puedes archivarlo" @click="openExternal(`${repo.url}/settings`)">Ajustes en GitHub</AppButton>
            </template>
          </InsightRow>
        </HealthSection>
      </template>
    </div>
  </div>
</template>

<style module>
.header {
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
}
.header > [role='tablist'] {
  margin-bottom: 0;
}
.note,
.notice {
  margin-bottom: var(--space-4);
}
.notice {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  padding: var(--space-3) var(--space-4);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
}
.meter {
  display: flex;
  gap: var(--space-1);
  width: 116px;
}
.meter > span {
  flex: 1;
  height: var(--space-2);
  border-radius: var(--radius-sm);
  background: var(--color-border-strong);
}
.meter > [data-passed='true'] {
  background: var(--color-state-idle);
}
.score {
  width: var(--space-8);
  text-align: right;
}
</style>

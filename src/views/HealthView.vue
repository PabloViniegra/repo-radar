<script setup lang="ts">
import { computed } from 'vue'
import TabBar from '@/components/ui/TabBar.vue'
import SkeletonRows from '@/components/ui/SkeletonRows.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import ErrorBanner from '@/components/ui/ErrorBanner.vue'
import AppButton from '@/components/ui/AppButton.vue'
import InsightRow from '@/components/domain/InsightRow.vue'
import { useDashboard } from '@/queries/useDashboard'
import { useRouteTab } from '@/composables/useRouteTab'
import { useNow } from '@/composables/useNow'
import { describeCoverage } from '@/domain/coverage'
import { ABANDONED_DAYS, abandonedRepos, abandonedText, repoChecklists, securityMeta, securityText } from '@/domain/health'
import type { StateMeta } from '@/domain/state'
import { openExternal } from '@/platform/tauri'

const TABS = ['security', 'checklist', 'abandoned'] as const

type Tab = (typeof TABS)[number]

const ABANDONED_META: StateMeta = { state: 'idle', icon: 'archive', label: 'Sin actividad' }

const dashboard = useDashboard()
const now = useNow()
const tab = useRouteTab<Tab>(TABS, () => 'security')

const checklists = computed(() => repoChecklists(dashboard.visibleRepos, dashboard.repoInsights))
const incomplete = computed(() => checklists.value.filter((c) => c.missing.length))
const abandoned = computed(() => (dashboard.viewer ? abandonedRepos(dashboard.visibleRepos, dashboard.viewer.login, now.value) : []))
const coverage = computed(() => describeCoverage(dashboard.coverage, ['repos']))
const unreadable = computed(() => dashboard.repoInsights.filter((insight) => insight.dependabot === null).length)

const tabs = computed(() => [
  { id: 'security' as const, label: 'Seguridad', count: dashboard.insightsLoaded ? dashboard.securityFindings.length : undefined, state: 'alert' as const },
  { id: 'checklist' as const, label: 'Checklist', count: dashboard.insightsLoaded ? incomplete.value.length : undefined, state: 'caution' as const },
  { id: 'abandoned' as const, label: 'Sin actividad', count: dashboard.loaded && !dashboard.coverage.repos ? abandoned.value.length : undefined },
])

const loading = computed(() => (tab.value === 'abandoned' ? !dashboard.loaded : !dashboard.insightsLoaded))

const empty = computed(() => {
  if (tab.value === 'security') return dashboard.securityFindings.length ? null : 'Sin alertas abiertas en los repos consultados'

  if (tab.value === 'checklist') return checklists.value.length ? null : 'Sin repositorios que revisar'

  if (abandoned.value.length) return null

  return dashboard.coverage.repos ? 'Sin repos inactivos entre los consultados' : `Todos tus repos tienen pushes en los últimos ${ABANDONED_DAYS} días`
})

function scoreMeta(missing: string[]): StateMeta {
  return missing.length ? { state: 'caution', icon: 'alert', label: 'Checklist incompleta' } : { state: 'ok', icon: 'check-circle-fill', label: 'Checklist completa' }
}

function securityUrl(nameWithOwner: string, secrets: number): string {
  return `https://github.com/${nameWithOwner}/security/${secrets ? 'secret-scanning' : 'dependabot'}`
}
</script>

<template>
  <div class="page">
    <header class="page-header">
      <h1 class="t-headline-lg">Salud</h1>
    </header>
    <ErrorBanner v-if="tab !== 'abandoned' && dashboard.insightsError" :error="dashboard.insightsError" @retry="dashboard.sync()" />
    <ErrorBanner v-else-if="coverage.error" :error="coverage.error" @retry="dashboard.sync()" />
    <TabBar v-model="tab" :tabs="tabs" panel-id="health-panel" />
    <div id="health-panel" role="tabpanel" :aria-labelledby="`health-panel-tab-${tab}`">
      <p v-if="coverage.limit" class="t-body-sm muted" :class="$style.note">{{ coverage.limit }}</p>
      <p v-if="tab === 'security' && unreadable" class="t-body-sm muted" :class="$style.note">
        GitHub no permite leer las alertas de Dependabot en {{ unreadable }} {{ unreadable === 1 ? 'repositorio' : 'repositorios' }}. El secret scanning solo se consulta en repos públicos que administras.
      </p>
      <SkeletonRows v-if="loading" />
      <EmptyState v-else-if="empty" :icon="tab === 'abandoned' ? 'repo' : 'check-circle'" :positive="tab !== 'abandoned'" :title="empty" />
      <div v-else-if="tab === 'security'" class="panel list">
        <InsightRow
          v-for="finding in dashboard.securityFindings"
          :key="finding.nameWithOwner"
          :href="securityUrl(finding.nameWithOwner, finding.secretAlerts)"
          :meta="securityMeta(finding)"
          :title="finding.nameWithOwner"
          :repo="null"
        >
          <span class="subtle truncate">{{ securityText(finding) }}</span>
        </InsightRow>
      </div>
      <div v-else-if="tab === 'checklist'" class="panel list" :data-defer-rows="checklists.length > 50 || undefined">
        <InsightRow v-for="entry in checklists" :key="entry.repo.id" :href="entry.repo.url" :meta="scoreMeta(entry.missing)" :title="entry.repo.nameWithOwner" :repo="null">
          <span class="subtle truncate">{{ entry.missing.length ? `Falta: ${entry.missing.join(', ')}` : 'Completo' }}</span>
          <template #aside>
            <span class="t-mono muted" :class="$style.score">{{ entry.score.passed }}/{{ entry.score.total }}</span>
          </template>
        </InsightRow>
      </div>
      <div v-else class="panel list">
        <InsightRow v-for="repo in abandoned" :key="repo.id" :href="repo.url" :meta="ABANDONED_META" :title="repo.nameWithOwner" :repo="null">
          <span class="subtle truncate">{{ abandonedText(repo, now) }}</span>
          <template #actions>
            <AppButton size="sm" variant="ghost" icon="archive" hint="Abre los ajustes del repositorio en GitHub, donde se archiva" @click="openExternal(`${repo.url}/settings`)">Archivar…</AppButton>
          </template>
        </InsightRow>
      </div>
    </div>
  </div>
</template>

<style module>
.note {
  margin-bottom: var(--space-3);
}
.score {
  width: 40px;
  text-align: right;
  font-size: var(--type-caption-size);
}
</style>

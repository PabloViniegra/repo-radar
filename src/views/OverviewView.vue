<script setup lang="ts">
import type { IconName } from '@/domain/icons'
import { computed, nextTick, ref, useTemplateRef, watch } from 'vue'
import { storeToRefs } from 'pinia'
import KbdKey from '@/components/ui/KbdKey.vue'
import SkeletonRows from '@/components/ui/SkeletonRows.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import CounterPill from '@/components/ui/CounterPill.vue'
import ErrorBanner from '@/components/ui/ErrorBanner.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppSelect from '@/components/ui/AppSelect.vue'
import SegmentedControl from '@/components/ui/SegmentedControl.vue'
import AttentionList from '@/components/domain/AttentionList.vue'
import DialRow from '@/components/domain/DialRow.vue'
import RepoNameFilter from '@/components/domain/RepoNameFilter.vue'
import RepoRow from '@/components/domain/RepoRow.vue'
import VisitChanges from '@/components/domain/VisitChanges.vue'
import { useDashboard } from '@/queries/useDashboard'
import { useOverviewStore } from '@/stores/overview'
import { useSettingsStore } from '@/stores/settings'
import { useVisitChangesStore } from '@/stores/visitChanges'
import { useShortcutHelp } from '@/composables/useShortcutHelp'
import { attentionCounterState } from '@/domain/attention'
import { describeCoverage, overviewScopes } from '@/domain/coverage'
import { unlistedVisitEvents, visibleVisitEvents } from '@/domain/changes'
import { buildDials } from '@/domain/dials'
import { filterRepos, type RepoScope, type RepoSort } from '@/domain/repos'
import type { SegmentedOption, SelectOption } from '@/domain/types'

const REPO_LIMIT = 12

const dashboard = useDashboard()
const { scope, sort, filter, attentionSkeleton } = storeToRefs(useOverviewStore())
const settings = useSettingsStore()
const visit = useVisitChangesStore()
const help = useShortcutHelp()
const repoHeading = useTemplateRef<HTMLElement>('repoHeading')
const attentionHeading = useTemplateRef<HTMLElement>('attentionHeading')

const showAll = ref(false)

const scopes: SegmentedOption<RepoScope>[] = [
  { id: 'all', label: 'Todos' },
  { id: 'pinned', label: 'Fijados' },
  { id: 'mine', label: 'Mi cuenta' },
  { id: 'failing', label: 'Con fallos' },
]

const sorts: SelectOption<RepoSort>[] = [
  { value: 'health', label: 'Orden: Estado' },
  { value: 'activity', label: 'Orden: Actividad' },
  { value: 'name', label: 'Orden: Nombre' },
]

const repos = computed(() =>
  dashboard.sortRepos(filterRepos(dashboard.visibleRepos, { scope: scope.value, text: filter.value, owner: dashboard.viewer?.login, pinned: settings.pinned }), sort.value),
)

const shownRepos = computed(() => (showAll.value || filter.value ? repos.value : repos.value.slice(0, REPO_LIMIT)))
const hiddenRepos = computed(() => repos.value.length - shownRepos.value.length)

const failedFirstLoad = computed(() => !dashboard.loaded && !!dashboard.snapshotError)
const staleSince = computed(() => (dashboard.snapshotError ? dashboard.lastSyncedAt : null))
const scopeAnnouncement = ref('')

const attentionState = computed(() => attentionCounterState(dashboard.attention))
const visitEvents = computed(() => unlistedVisitEvents(visibleVisitEvents(visit.events, settings.showBotPrs), { failingRepos: dashboard.failingRepos, reviewRequested: dashboard.visibleReviewRequested }))
const coverage = computed(() => describeCoverage(dashboard.coverage, overviewScopes))

const dials = computed(() =>
  buildDials({
    repoCount: dashboard.visibleRepos.length,
    failingRepos: dashboard.failingRepos,
    reviewRequested: dashboard.visibleReviewRequested,
    reviewsIncomplete: !!dashboard.coverage.reviewRequested,
    personalPrsIncomplete: dashboard.personalPrsIncomplete,
    issuesIncomplete: !!dashboard.coverage.assignedIssues,
    personalPrCount: dashboard.personalPrCount,
    assignedIssues: dashboard.assignedIssues,
  }),
)

const announcement = computed(() => {
  if (!dashboard.loaded) return ''
  const n = dashboard.attention.length

  if (n) return `${n} ${n === 1 ? 'elemento requiere' : 'elementos requieren'} atención`

  if (staleSince.value || dashboard.overviewIncomplete) return ''

  return dashboard.snoozedCount ? 'Sin pendientes nuevos' : 'Todo en orden'
})

const empty = computed<{ icon: IconName; positive: boolean; title: string; hint?: string }>(() => {
  if (filter.value) return { icon: 'filter', positive: false, title: `Nada coincide con «${filter.value}»` }

  if (dashboard.coverage.repos) return { icon: 'repo', positive: false, title: 'Sin coincidencias en los repositorios consultados' }

  if (scope.value === 'failing') return { icon: 'check-circle', positive: true, title: 'Sin repositorios con fallos' }

  if (scope.value === 'pinned') return { icon: 'pin', positive: false, title: 'Sin repositorios fijados', hint: 'Fija un repositorio desde su fila para tenerlo siempre a mano.' }

  if (scope.value === 'mine') return { icon: 'repo', positive: false, title: 'Sin repositorios en tu cuenta' }

  return { icon: 'repo', positive: false, title: 'Sin repositorios', hint: 'Si esperabas repositorios de una organización, revisa que el token tenga acceso a ella.' }
})

async function showFailingRepos() {
  filter.value = ''
  scope.value = 'failing'
  await nextTick()
  repoHeading.value?.focus()
}

function markChangesSeen(): void {
  visit.markSeen()
  attentionHeading.value?.focus()
}

watch([scope, sort, filter], () => (showAll.value = false))

watch(scope, (next) => {
  const option = scopes.find((o) => o.id === next)

  scopeAnnouncement.value = `Alcance: ${option?.label}, ${repos.value.length} repositorios`
})
</script>

<template>
  <div class="page">
    <header class="page-header">
      <h1 class="t-headline-lg">Resumen</h1>
      <AppButton :class="$style.help" size="sm" variant="ghost" :aria-keyshortcuts="settings.characterShortcuts ? '?' : undefined" @click="help.show()">
        Atajos <KbdKey v-if="settings.characterShortcuts" aria-hidden="true">?</KbdKey>
      </AppButton>
    </header>

    <ErrorBanner v-if="dashboard.error && dashboard.error.kind !== 'offline' && !failedFirstLoad" :error="dashboard.error" @retry="dashboard.sync()" />
    <ErrorBanner v-if="coverage.error" :error="coverage.error" @retry="dashboard.sync()" />

    <section class="section">
      <div class="section-header">
        <h2 ref="attentionHeading" tabindex="-1" class="t-headline-md" :class="$style.heading">
          Requiere atención
          <CounterPill v-if="dashboard.loaded && (!dashboard.overviewIncomplete || dashboard.attention.length)" :value="dashboard.attention.length" :state="attentionState" />
        </h2>
      </div>
      <p :class="$style['sr-only']" role="status">{{ announcement }}</p>
      <p :class="$style['sr-only']" role="status">{{ scopeAnnouncement }}</p>
      <EmptyState v-if="failedFirstLoad && dashboard.snapshotError" :icon="dashboard.snapshotError.kind === 'offline' ? 'cloud-offline' : 'alert'" title="No se han podido cargar los datos" :hint="dashboard.snapshotError.message">
        <AppButton size="sm" @click="dashboard.sync()">Reintentar</AppButton>
      </EmptyState>
      <SkeletonRows v-else-if="!dashboard.loaded" :rows="attentionSkeleton.rows" :style="{ minHeight: `${attentionSkeleton.height}px` }" />
      <AttentionList v-else :items="dashboard.attention" :stale-since="staleSince" />
      <p v-if="coverage.limit" class="t-body-sm muted">{{ coverage.limit }}</p>
    </section>

    <DialRow v-if="!failedFirstLoad" :class="$style.dials" :dials="dials" :loading="!dashboard.loaded" @show-failing="showFailingRepos" />

    <VisitChanges v-if="visitEvents.length" :events="visitEvents" @seen="markChangesSeen" />

    <section v-if="!failedFirstLoad" class="section">
      <div class="section-header" :class="$style['repos-header']">
        <h2 ref="repoHeading" tabindex="-1" class="t-headline-md" :class="$style.heading">
          Repositorios
          <CounterPill v-if="dashboard.loaded" :value="repos.length" />
        </h2>
        <div :class="$style.controls">
          <span :class="$style.scope">
            <SegmentedControl v-model="scope" :options="scopes" label="Alcance" :keyshortcuts="settings.characterShortcuts ? 'f' : undefined" />
            <KbdKey v-if="settings.characterShortcuts" aria-hidden="true">f</KbdKey>
          </span>
          <RepoNameFilter v-model="filter" :shortcut-enabled="settings.characterShortcuts" />
          <AppSelect v-model="sort" :options="sorts" label="Ordenar repositorios" />
        </div>
      </div>

      <SkeletonRows v-if="!dashboard.loaded" :rows="8" />
      <EmptyState v-else-if="!repos.length" :icon="empty.icon" :positive="empty.positive" :title="empty.title" :hint="empty.hint">
        <AppButton v-if="filter" size="sm" variant="ghost" @click="filter = ''">Limpiar filtro</AppButton>
      </EmptyState>
      <div v-else class="panel list" :data-defer-rows="shownRepos.length > 50 || undefined">
        <RepoRow v-for="repo in shownRepos" :key="repo.id" :repo="repo" />
        <button v-if="hiddenRepos || showAll" type="button" class="t-body-sm" :class="$style.more" :aria-expanded="showAll" @click="showAll = !showAll">
          {{ showAll ? 'Ver menos' : `Ver ${hiddenRepos} más` }}
        </button>
      </div>
    </section>
  </div>
</template>

<style module>
.heading {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
}
/* Programmatic focus target for the failing-repos dial, not an interactive control. */
.heading:focus,
.heading:focus-visible {
  outline: 0;
}
.help {
  margin-left: auto;
}
.scope {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
}
.dials {
  margin-block: var(--space-6);
}
.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}
.controls {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  align-items: center;
  gap: var(--space-2);
}
.repos-header {
  flex-wrap: wrap;
}
.more {
  width: 100%;
  padding: var(--space-2) var(--space-3);
  border: 0;
  border-top: 1px solid var(--color-border);
  background: transparent;
  color: var(--color-text-muted);
  text-align: left;
  transition:
    background-color var(--motion-fast) var(--motion-ease-out),
    color var(--motion-fast) var(--motion-ease-out);
}
.more:hover {
  color: var(--color-text);
  background: var(--color-surface-raised);
}
</style>

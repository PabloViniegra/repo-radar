<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { storeToRefs } from 'pinia'
import OctIcon from '@/components/ui/OctIcon.vue'
import KbdKey from '@/components/ui/KbdKey.vue'
import SkeletonRows from '@/components/ui/SkeletonRows.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import CounterPill from '@/components/ui/CounterPill.vue'
import ErrorBanner from '@/components/ui/ErrorBanner.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppSelect from '@/components/ui/AppSelect.vue'
import SegmentedControl from '@/components/ui/SegmentedControl.vue'
import AttentionList from '@/components/domain/AttentionList.vue'
import AttentionCounts, { type AttentionCount } from '@/components/domain/AttentionCounts.vue'
import RepoRow from '@/components/domain/RepoRow.vue'
import { useDashboard } from '@/queries/useDashboard'
import { useOverviewStore } from '@/stores/overview'
import { useShortcutHelp } from '@/composables/useShortcutHelp'
import { attentionCounterState } from '@/domain/attention'
import { filterRepos, type RepoScope, type RepoSort } from '@/domain/repos'

const REPO_LIMIT = 12

const dashboard = useDashboard()
const { scope, sort, filter } = storeToRefs(useOverviewStore())
const help = useShortcutHelp()

const showAll = ref(false)

const scopes: { id: RepoScope; label: string }[] = [
  { id: 'all', label: 'Todos' },
  { id: 'mine', label: 'Mi cuenta' },
  { id: 'failing', label: 'Con fallos' },
]

const sorts: { value: RepoSort; label: string }[] = [
  { value: 'health', label: 'Orden: Estado' },
  { value: 'activity', label: 'Orden: Actividad' },
  { value: 'name', label: 'Orden: Nombre' },
]

const repos = computed(() =>
  dashboard.sortRepos(filterRepos(dashboard.visibleRepos, { scope: scope.value, text: filter.value, owner: dashboard.viewer?.login }), sort.value),
)

const shownRepos = computed(() => (showAll.value || filter.value ? repos.value : repos.value.slice(0, REPO_LIMIT)))
const hiddenRepos = computed(() => repos.value.length - shownRepos.value.length)

const failedFirstLoad = computed(() => !dashboard.loaded && !!dashboard.snapshotError)
const staleSince = computed(() => (dashboard.snapshotError ? dashboard.lastSyncedAt : null))
const scopeAnnouncement = ref('')

const attentionState = computed(() => attentionCounterState(dashboard.attention))

const counts = computed<AttentionCount[]>(() => {
  const plural = (n: number, one: string, many: string) => (n === 1 ? one : many)
  const ci = dashboard.failingRepos.length
  const reviews = dashboard.reviewRequested.length
  const prs = dashboard.openPrCount
  const issues = dashboard.assignedIssues.length

  return [
    { id: 'ci', value: ci, label: plural(ci, 'repo con CI fallando', 'repos con CI fallando'), to: '/actions?tab=failing', state: 'closed' },
    { id: 'reviews', value: reviews, label: plural(reviews, 'revisión pendiente', 'revisiones pendientes'), to: '/pulls?tab=review', state: 'pending' },
    { id: 'prs', value: prs, label: plural(prs, 'PR tuyo o asignado', 'PRs tuyos o asignados'), to: '/pulls' },
    { id: 'issues', value: issues, label: plural(issues, 'issue asignado', 'issues asignados'), to: '/issues?tab=assigned' },
  ]
})

const announcement = computed(() => {
  if (!dashboard.loaded) return ''
  const n = dashboard.attention.length

  return n ? `${n} ${n === 1 ? 'elemento requiere' : 'elementos requieren'} atención` : 'Todo en orden'
})

const empty = computed(() => {
  if (filter.value) return { icon: 'filter', positive: false, title: `Nada coincide con «${filter.value}»` }

  if (scope.value === 'failing') return { icon: 'check-circle', positive: true, title: 'Sin repositorios con fallos' }

  if (scope.value === 'mine') return { icon: 'repo', positive: false, title: 'Sin repositorios en tu cuenta' }

  return { icon: 'repo', positive: false, title: 'Sin repositorios', hint: 'Si esperabas repositorios de una organización, revisa que el token tenga acceso a ella.' }
})

function onFilterEscape(e: KeyboardEvent) {
  if (filter.value) filter.value = ''
  else if (e.target instanceof HTMLElement) e.target.blur()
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
      <AppButton :class="$style.help" size="sm" variant="ghost" aria-keyshortcuts="?" @click="help.show()">
        Atajos <KbdKey aria-hidden="true">?</KbdKey>
      </AppButton>
    </header>

    <ErrorBanner v-if="dashboard.error && dashboard.error.kind !== 'offline' && !failedFirstLoad" :error="dashboard.error" @retry="dashboard.sync()" />

    <section class="section">
      <div class="section-header">
        <h2 class="t-headline-md" :class="$style.heading">
          Requiere atención
          <CounterPill v-if="dashboard.loaded" :value="dashboard.attention.length" :state="attentionState" />
        </h2>
      </div>
      <p :class="$style['sr-only']" role="status">{{ announcement }}</p>
      <p :class="$style['sr-only']" role="status">{{ scopeAnnouncement }}</p>
      <EmptyState v-if="failedFirstLoad && dashboard.snapshotError" :icon="dashboard.snapshotError.kind === 'offline' ? 'cloud-offline' : 'alert'" title="No se han podido cargar los datos" :hint="dashboard.snapshotError.message">
        <AppButton size="sm" @click="dashboard.sync()">Reintentar</AppButton>
      </EmptyState>
      <SkeletonRows v-else-if="!dashboard.loaded" :rows="3" />
      <AttentionList v-else :items="dashboard.attention" :stale-since="staleSince" />
      <AttentionCounts v-if="dashboard.loaded" :class="$style.counts" :counts="counts" />
    </section>

    <section v-if="!failedFirstLoad" class="section">
      <div class="section-header" :class="$style['repos-header']">
        <h2 class="t-headline-md" :class="$style.heading">
          Repositorios
          <CounterPill v-if="dashboard.loaded" :value="repos.length" />
        </h2>
        <div :class="$style.controls">
          <span :class="$style.scope">
            <SegmentedControl v-model="scope" :options="scopes" label="Alcance" keyshortcuts="f" />
            <KbdKey aria-hidden="true">f</KbdKey>
          </span>
          <label :class="$style.filter">
            <OctIcon name="filter" :size="14" class="subtle" />
            <input
              v-model="filter"
              data-filter
              placeholder="Filtrar…"
              spellcheck="false"
              aria-label="Filtrar repositorios"
              aria-keyshortcuts="/"
              @keydown.esc.stop="onFilterEscape"
            />
            <KbdKey v-if="!filter" aria-hidden="true">/</KbdKey>
          </label>
          <AppSelect v-model="sort" :options="sorts" label="Ordenar repositorios" />
        </div>
      </div>

      <SkeletonRows v-if="!dashboard.loaded" :rows="8" />
      <EmptyState v-else-if="!repos.length" :icon="empty.icon" :positive="empty.positive" :title="empty.title" :hint="empty.hint">
        <AppButton v-if="filter" size="sm" variant="ghost" @click="filter = ''">Limpiar filtro</AppButton>
      </EmptyState>
      <div v-else class="card list">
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
.help {
  margin-left: auto;
}
.scope {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
}
.counts {
  margin-top: var(--space-3);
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
.filter {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  height: 32px;
  padding: 0 var(--space-2);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-surface-subtle);
  transition: border-color var(--motion-fast) var(--motion-ease-out);
}
.filter:hover,
.filter:focus-within {
  border-color: var(--color-border-strong);
}
.filter:has(input:focus-visible) {
  outline: 2px solid var(--color-focus);
  outline-offset: 2px;
}
.filter input {
  width: 18ch;
  border: 0;
  outline: 0;
  background: transparent;
  font-size: var(--type-body-sm-size);
  user-select: text;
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
  background: var(--color-surface-subtle);
}
</style>

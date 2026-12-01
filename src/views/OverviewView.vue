<script setup lang="ts">
import { computed, ref } from 'vue'
import OctIcon from '@/components/ui/OctIcon.vue'
import KbdKey from '@/components/ui/KbdKey.vue'
import SkeletonRows from '@/components/ui/SkeletonRows.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import CounterPill from '@/components/ui/CounterPill.vue'
import ErrorBanner from '@/components/ui/ErrorBanner.vue'
import AppSelect from '@/components/ui/AppSelect.vue'
import SegmentedControl from '@/components/ui/SegmentedControl.vue'
import AttentionList from '@/components/domain/AttentionList.vue'
import SummaryTile from '@/components/domain/SummaryTile.vue'
import RepoRow from '@/components/domain/RepoRow.vue'
import { useDashboard } from '@/queries/useDashboard'
import { attentionCounterState } from '@/domain/attention'

const dashboard = useDashboard()

type Scope = 'all' | 'failing' | 'mine'

type SortKey = 'health' | 'activity' | 'name'

const filter = ref('')
const scope = ref<Scope>('all')
const sort = ref<SortKey>('health')

const scopes: { id: Scope; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'mine', label: 'Mine' },
  { id: 'failing', label: 'Failing' },
]

const sorts: { value: SortKey; label: string }[] = [
  { value: 'health', label: 'Sort: Health' },
  { value: 'activity', label: 'Sort: Activity' },
  { value: 'name', label: 'Sort: Name' },
]

const repos = computed(() => {
  const q = filter.value.trim().toLowerCase()
  let list = dashboard.visibleRepos

  if (scope.value === 'failing') list = dashboard.failingRepos

  if (scope.value === 'mine') list = list.filter((r) => r.owner === dashboard.viewer?.login)

  if (q) list = list.filter((r) => r.nameWithOwner.toLowerCase().includes(q) || r.description?.toLowerCase().includes(q))

  return dashboard.sortRepos(list, sort.value)
})

const attentionState = computed(() => attentionCounterState(dashboard.attention))
</script>

<template>
  <div class="page">
    <header class="page-header">
      <h1 class="t-headline-lg">Overview</h1>
      <p v-if="dashboard.loaded" class="t-body-sm muted">
        {{ dashboard.visibleRepos.length }} repositories · {{ dashboard.viewer?.login }}
      </p>
    </header>

    <ErrorBanner v-if="dashboard.error && dashboard.error.kind !== 'offline'" :error="dashboard.error" @retry="dashboard.sync()" />

    <section class="section">
      <div class="section-header">
        <h2 class="t-headline-md" :class="$style.heading">
          Needs attention
          <CounterPill v-if="dashboard.loaded" :value="dashboard.attention.length" :state="attentionState" />
        </h2>
      </div>
      <SkeletonRows v-if="!dashboard.loaded" :rows="3" />
      <AttentionList v-else :items="dashboard.attention" />
    </section>

    <section class="section card" :class="$style.readout" aria-label="Totals">
      <SummaryTile label="PRs involving you" :value="dashboard.openPrCount" to="/pulls" />
      <SummaryTile label="Failing runs" :value="dashboard.failingRuns.length" state="closed" to="/actions?tab=failing" />
      <SummaryTile label="Review requests" :value="dashboard.reviewRequested.length" state="pending" to="/pulls?tab=review" />
      <SummaryTile label="Assigned issues" :value="dashboard.assignedIssues.length" to="/issues?tab=assigned" />
    </section>

    <section class="section">
      <div class="section-header">
        <h2 class="t-headline-md">Repositories</h2>
        <div :class="$style.controls">
          <SegmentedControl v-model="scope" :options="scopes" label="Scope" />
          <label :class="$style.filter">
            <OctIcon name="filter" :size="14" class="subtle" />
            <input v-model="filter" data-filter placeholder="Filter…" spellcheck="false" aria-label="Filter repositories" aria-keyshortcuts="/" />
            <KbdKey v-if="!filter" aria-hidden="true">/</KbdKey>
          </label>
          <AppSelect v-model="sort" :options="sorts" label="Sort repositories" />
        </div>
      </div>

      <SkeletonRows v-if="!dashboard.loaded" :rows="8" />
      <EmptyState
        v-else-if="!repos.length"
        :icon="scope === 'failing' ? 'check-circle' : 'repo'"
        :positive="scope === 'failing'"
        :title="scope === 'failing' ? 'No failing repositories' : 'No repositories'"
        :hint="filter ? `Nothing matches “${filter}”` : undefined"
      />
      <div v-else class="card list">
        <RepoRow v-for="repo in repos" :key="repo.id" :repo="repo" />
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
.readout {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  overflow: hidden;
}
.readout > * + * {
  border-left: 1px solid var(--color-border);
}
.controls {
  display: flex;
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
  width: 160px;
  border: 0;
  outline: 0;
  background: transparent;
  font-size: var(--type-body-sm-size);
  user-select: text;
}
</style>

<script setup lang="ts">
import { computed, ref } from 'vue'
import OctIcon from '@/components/ui/OctIcon.vue'
import KbdKey from '@/components/ui/KbdKey.vue'
import SkeletonRows from '@/components/ui/SkeletonRows.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import CounterPill from '@/components/ui/CounterPill.vue'
import ErrorBanner from '@/components/ui/ErrorBanner.vue'
import AttentionList from '@/components/domain/AttentionList.vue'
import SummaryTile from '@/components/domain/SummaryTile.vue'
import RepoRow from '@/components/domain/RepoRow.vue'
import { useDashboardStore } from '@/stores/dashboard'
import { attentionCounterState } from '@/domain/attention'

const dashboard = useDashboardStore()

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
          <div :class="$style.segmented" role="radiogroup" aria-label="Scope">
            <button
              v-for="s in scopes"
              :key="s.id"
              role="radio"
              :aria-checked="scope === s.id"
              :class="{ [$style.on]: scope === s.id }"
              @click="scope = s.id"
            >
              {{ s.label }}
            </button>
          </div>
          <label :class="$style.filter">
            <OctIcon name="filter" :size="14" class="subtle" />
            <input v-model="filter" data-filter placeholder="Filter…" spellcheck="false" aria-label="Filter repositories" aria-keyshortcuts="/" />
            <KbdKey v-if="!filter" aria-hidden="true">/</KbdKey>
          </label>
          <select v-model="sort" :class="$style.select" aria-label="Sort repositories">
            <option value="health">Sort: Health</option>
            <option value="activity">Sort: Activity</option>
            <option value="name">Sort: Name</option>
          </select>
        </div>
      </div>

      <SkeletonRows v-if="!dashboard.loaded" :rows="8" />
      <EmptyState
        v-else-if="!repos.length"
        :icon="scope === 'failing' ? 'check-circle' : 'repo'"
        :positive="scope === 'failing'"
        :title="scope === 'failing' ? 'All clear' : 'No repositories'"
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
.segmented {
  display: inline-flex;
  padding: 2px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-surface-subtle);
}
.segmented button {
  height: 26px;
  padding: 0 var(--space-3);
  border: 0;
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--color-text-muted);
  font-size: var(--type-body-sm-size);
  font-weight: var(--type-body-medium-weight);
  transition:
    background-color var(--motion-fast) var(--motion-ease-out),
    color var(--motion-fast) var(--motion-ease-out);
}
.segmented button:hover {
  color: var(--color-text);
}
.segmented button.on {
  background: var(--color-surface);
  color: var(--color-text);
  box-shadow: 0 0 0 1px var(--color-border);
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
}
.filter:focus-within {
  border-color: var(--color-border-strong);
}
.filter input {
  width: 160px;
  border: 0;
  outline: 0;
  background: transparent;
  font-size: var(--type-body-sm-size);
  user-select: text;
}
.select {
  height: 32px;
  padding: 0 var(--space-2);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-surface);
  font-size: var(--type-body-sm-size);
}
</style>

<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import OctIcon from '@/components/ui/OctIcon.vue'
import CounterPill from '@/components/ui/CounterPill.vue'
import StatusDot from '@/components/ui/StatusDot.vue'
import { useDashboard } from '@/queries/useDashboard'
import { openExternal } from '@/platform/tauri'
import type { UiState } from '@/domain/state'

const dashboard = useDashboard()

const items = computed<{ to: string; label: string; icon: string; count?: number; state?: UiState }[]>(() => [
  { to: '/', label: 'Resumen', icon: 'home' },
  { to: '/pulls', label: 'Pull requests', icon: 'git-pull-request', count: dashboard.openPrCount },
  {
    to: '/actions',
    label: 'Actions',
    icon: 'play',
    count: dashboard.runsLoaded ? dashboard.failingRuns.length : undefined,
    state: 'closed',
  },
  { to: '/issues', label: 'Issues', icon: 'issue-opened', count: dashboard.assignedIssues.length },
])
</script>

<template>
  <nav :class="$style.sidebar" aria-label="Principal">
    <div :class="$style.group">
      <RouterLink v-for="item in items" :key="item.to" :to="item.to" :class="$style['nav-item']" active-class="" :exact-active-class="$style['nav-item--active']" :title="item.label">
        <OctIcon :name="item.icon" />
        <span class="truncate" :class="$style.label">{{ item.label }}</span>
        <CounterPill v-if="item.count !== undefined && dashboard.loaded" :class="[$style.count, { [$style['count--alert']]: item.state && item.count }]" :value="item.count" :state="item.state" />
      </RouterLink>
    </div>

    <div v-if="dashboard.pinnedRepos.length" :class="$style.group">
      <p class="t-label-caps subtle" :class="$style['group-title']">Fijados</p>
      <button
        v-for="repo in dashboard.pinnedRepos"
        :key="repo.id"
        :class="$style['nav-item']"
        :title="`${repo.nameWithOwner} · ${dashboard.healthById.get(repo.id)?.label}`"
        @click="openExternal(repo.url)"
      >
        <span :class="$style['dot-slot']">
          <StatusDot :state="dashboard.healthById.get(repo.id)?.state ?? 'draft'" :pulse="dashboard.healthById.get(repo.id)?.pulse" />
        </span>
        <span class="truncate" :class="$style.label">{{ repo.name }}</span>
      </button>
    </div>

    <div :class="$style.spacer" />

    <div :class="$style.group">
      <RouterLink to="/settings" :class="$style['nav-item']" active-class="" :exact-active-class="$style['nav-item--active']" title="Ajustes">
        <OctIcon name="gear" />
        <span :class="$style.label">Ajustes</span>
      </RouterLink>
    </div>
  </nav>
</template>

<style module>
.sidebar {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  width: var(--size-sidebar);
  flex-shrink: 0;
  padding: var(--space-3);
  border-right: 1px solid var(--color-border);
  background: var(--color-background);
  overflow-y: auto;
}
.group {
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.group-title {
  padding: 0 var(--space-2) var(--space-1);
}
.nav-item {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  height: 32px;
  padding: 0 var(--space-2);
  border: 0;
  border-radius: var(--radius-md);
  background: transparent;
  color: var(--color-text-muted);
  font-weight: var(--type-body-medium-weight);
  text-decoration: none;
  text-align: left;
  transition:
    background-color var(--motion-fast) var(--motion-ease-out),
    color var(--motion-fast) var(--motion-ease-out);
}
.nav-item:hover {
  background: var(--color-surface-subtle);
  color: var(--color-text);
}
.nav-item--active {
  background: var(--color-surface-muted);
  color: var(--color-text);
}
/* the neutral counter shares surface-muted with the active item and would vanish */
.nav-item--active .count:not([data-state]) {
  background: var(--color-border-strong);
  color: var(--color-text);
}
.label {
  flex: 1;
}
.dot-slot {
  display: inline-flex;
  justify-content: center;
  width: 16px;
}
.spacer {
  flex: 1;
}

/* collapse to icons on narrow windows */
@media (max-width: 1100px) {
  .sidebar {
    width: var(--size-sidebar-collapsed);
    padding: var(--space-3) var(--space-2);
  }
  .label,
  .count,
  .group-title {
    display: none;
  }
  .nav-item {
    position: relative;
    justify-content: center;
    padding: 0;
  }
  /* stateful counts (failing runs) stay visible as a corner badge so the glance survives a narrow window */
  .count--alert {
    display: inline-flex;
    position: absolute;
    top: -4px;
    right: -2px;
  }
}
</style>

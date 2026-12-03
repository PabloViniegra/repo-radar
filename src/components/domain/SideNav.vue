<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import AppIcon from '@/components/ui/AppIcon.vue'
import CounterPill from '@/components/ui/CounterPill.vue'
import SyncIndicator from './SyncIndicator.vue'
import { useDashboard } from '@/queries/useDashboard'
import { useSettingsStore } from '@/stores/settings'
import type { IconName } from '@/domain/icons'
import type { UiState } from '@/domain/state'

interface RailItem {
  to: string
  label: string
  icon: IconName
  shortcut: string
  count?: number
  state?: UiState
}

const dashboard = useDashboard()
const settings = useSettingsStore()

const items = computed<RailItem[]>(() => [
  { to: '/', label: 'Resumen', icon: 'home', shortcut: 'G O' },
  { to: '/pulls', label: 'Pull requests', icon: 'git-pull-request', shortcut: 'G P', count: dashboard.coverage.reviewRequested || dashboard.personalPrsIncomplete ? undefined : dashboard.openPrCount },
  { to: '/actions', label: 'Actions', icon: 'play', shortcut: 'G A', count: dashboard.runsLoaded && !dashboard.runsError && !dashboard.runsPrevious && dashboard.runsCoverage?.checked === dashboard.runsCoverage?.total ? dashboard.failingRuns.length : undefined, state: 'alert' },
  { to: '/issues', label: 'Issues', icon: 'issue-opened', shortcut: 'G I', count: dashboard.coverage.assignedIssues ? undefined : dashboard.assignedIssues.length },
])

const settingsItem: RailItem = { to: '/settings', label: 'Ajustes', icon: 'gear', shortcut: 'G S' }

function hint(item: RailItem) {
  return settings.characterShortcuts ? `${item.label} (${item.shortcut})` : item.label
}
</script>

<template>
  <nav :class="$style.rail" aria-label="Principal">
    <RouterLink
      v-for="item in [...items, settingsItem]"
      :key="item.to"
      :to="item.to"
      :class="[$style.button, { [$style.settings]: item === settingsItem }]"
      active-class=""
      :exact-active-class="$style.active"
      :title="hint(item)"
      :aria-label="item.count && dashboard.loaded ? `${item.label}, ${item.count}` : item.label"
    >
      <AppIcon :name="item.icon" :size="20" />
      <CounterPill v-if="item.count && dashboard.loaded" :class="$style.count" :value="item.count" :state="item.state" />
    </RouterLink>
    <SyncIndicator :class="$style.sync" />
  </nav>
</template>

<style module>
.rail {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-2);
  width: var(--size-rail);
  flex-shrink: 0;
  padding: var(--space-3) 0 var(--space-4);
  background: var(--color-background);
}
.button {
  position: relative;
  display: inline-grid;
  place-items: center;
  width: var(--size-rail-button);
  height: var(--size-rail-button);
  border-radius: var(--radius-full);
  background: var(--color-surface);
  color: var(--color-text-muted);
  text-decoration: none;
  transition:
    background-color var(--motion-fast) var(--motion-ease-out),
    color var(--motion-fast) var(--motion-ease-out);
}
.button:hover {
  background: var(--color-surface-raised);
  color: var(--color-text);
}
.active,
.active:hover {
  background: var(--color-primary);
  color: var(--color-on-primary);
  box-shadow: var(--shadow-raised);
}
.settings {
  margin-top: auto;
}
.count {
  position: absolute;
  top: -2px;
  right: -4px;
}
.sync {
  margin-top: var(--space-2);
}
</style>

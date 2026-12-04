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
  unit?: (n: number) => string
  state?: UiState
}

const plural = (one: string, many: string) => (n: number) => `${n} ${n === 1 ? one : many}`

const dashboard = useDashboard()
const settings = useSettingsStore()

const items = computed<RailItem[]>(() => [
  { to: '/', label: 'Resumen', icon: 'home', shortcut: 'g o' },
  {
    to: '/pulls',
    label: 'Pull requests',
    icon: 'git-pull-request',
    shortcut: 'g p',
    count: dashboard.coverage.reviewRequested ? undefined : dashboard.visibleReviewRequested.length,
    unit: plural('revisión pendiente', 'revisiones pendientes'),
    state: 'caution',
  },
  {
    to: '/actions',
    label: 'Actions',
    icon: 'play',
    shortcut: 'g a',
    count: dashboard.runsLoaded && !dashboard.runsError && !dashboard.runsPrevious && dashboard.runsCoverage?.checked === dashboard.runsCoverage?.total ? dashboard.failingRuns.length : undefined,
    unit: plural('ejecución fallida', 'ejecuciones fallidas'),
    state: 'alert',
  },
  { to: '/issues', label: 'Issues', icon: 'issue-opened', shortcut: 'g i', count: dashboard.coverage.assignedIssues ? undefined : dashboard.assignedIssues.length, unit: plural('issue asignado', 'issues asignados') },
])

const settingsItem: RailItem = { to: '/settings', label: 'Ajustes', icon: 'gear', shortcut: 'g s' }

function name(item: RailItem) {
  return item.count && item.unit && dashboard.loaded ? `${item.label}, ${item.unit(item.count)}` : item.label
}

function hint(item: RailItem) {
  return settings.characterShortcuts ? `${name(item)} (${item.shortcut})` : name(item)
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
      :aria-label="name(item)"
    >
      <AppIcon :name="item.icon" :size="20" />
      <CounterPill v-if="item.count && dashboard.loaded" :class="$style.count" :value="item.count" :state="item.state" />
      <span class="t-caption" :class="$style.tip" aria-hidden="true">{{ hint(item) }}</span>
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
.tip {
  position: absolute;
  left: calc(100% + var(--space-2));
  z-index: 1;
  padding: var(--space-2);
  border-radius: var(--radius-md);
  background: var(--color-tooltip);
  color: var(--color-on-tooltip);
  white-space: nowrap;
  pointer-events: none;
  opacity: 0;
  transition: opacity var(--motion-tooltip) var(--motion-tooltip-ease) 0s;
}
.button:hover .tip,
.button:focus-visible .tip {
  opacity: 1;
  transition-delay: var(--motion-tooltip-delay);
}
.button:focus-visible .tip {
  transition-delay: 0s;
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

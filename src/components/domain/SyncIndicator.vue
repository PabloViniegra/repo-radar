<script setup lang="ts">
import { useTemplateRef } from 'vue'
import { useSpin } from '@/animations'
import AppIcon from '@/components/ui/AppIcon.vue'
import RadarPing from '@/components/ui/RadarPing.vue'
import { useDashboard } from '@/queries/useDashboard'
import { useSyncStatus } from '@/composables/useSyncStatus'
import { vTooltip } from '@/directives/tooltip'

const dashboard = useDashboard()
const { failed, tooltip } = useSyncStatus()
const icon = useTemplateRef<HTMLElement>('icon')

useSpin(icon, () => dashboard.syncing && !failed.value)
</script>

<template>
  <button
    :class="$style.key"
    v-tooltip:right="tooltip"
    :aria-label="`Actualizar. ${tooltip}`"
    :aria-disabled="dashboard.syncing || undefined"
    @click="dashboard.syncing || dashboard.sync()"
  >
    <span ref="icon" :key="failed ? 'alert' : 'sync'" :class="$style.icon"><AppIcon :name="failed ? 'alert' : 'sync'" :size="20" /></span>
    <RadarPing :class="$style.ping" :trigger="failed || dashboard.syncing ? null : dashboard.runsSyncedAt" />
  </button>
</template>

<style module>
.key {
  position: relative;
  display: inline-grid;
  place-items: center;
  width: var(--size-rail-button);
  height: var(--size-rail-button);
  border: 0;
  border-radius: var(--radius-full);
  background: var(--color-signal);
  color: var(--color-on-signal);
  box-shadow: var(--shadow-raised);
  transition: opacity var(--motion-fast) var(--motion-ease-out);
}
.key:hover {
  opacity: 0.9;
}
.key[aria-disabled='true'] {
  cursor: progress;
}
.icon {
  display: inline-flex;
}
.ping {
  color: var(--color-signal);
}
</style>

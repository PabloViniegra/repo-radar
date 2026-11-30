<script setup lang="ts">
import { computed } from 'vue'
import OctIcon from '@/components/ui/OctIcon.vue'
import { useDashboardStore } from '@/stores/dashboard'
import { absoluteTime, clockTime, relativeTime } from '@/domain/time'
import { useNow } from '@/composables/useNow'

const now = useNow()

const dashboard = useDashboardStore()

const failed = computed(() => !!dashboard.error)

const text = computed(() => {
  void now.value // re-render as time passes

  if (dashboard.syncing && !dashboard.loaded) return 'Syncing…'

  const when = dashboard.lastSyncedAt ? relativeTime(dashboard.lastSyncedAt) : 'Not synced'
  const err = dashboard.error

  if (!err) return when

  if (err.kind === 'rate-limit') return err.resetAt ? `Rate limited · until ${clockTime(err.resetAt)}` : 'Rate limited'

  return `${err.kind === 'offline' ? 'Offline' : 'Sync failed'} · ${when}`
})

const tooltip = computed(() => {
  const parts: string[] = []

  if (dashboard.error) {
    parts.push(
      dashboard.error.kind === 'rate-limit' && dashboard.error.resetAt
        ? `Rate limit reached — resets at ${clockTime(dashboard.error.resetAt)}`
        : dashboard.error.message,
    )
  }

  if (dashboard.lastSyncedAt) parts.push(`Last synced ${absoluteTime(dashboard.lastSyncedAt)}`)

  if (dashboard.rateLimit) parts.push(`API: ${dashboard.rateLimit.remaining}/${dashboard.rateLimit.limit} remaining`)
  parts.push('Press R to refresh')

  return parts.join('\n')
})
</script>

<template>
  <button
    :class="[$style.sync, { [$style['sync--error']]: failed }]"
    :title="tooltip"
    :aria-label="`Refresh. ${tooltip}`"
    :disabled="dashboard.syncing"
    @click="dashboard.sync()"
  >
    <OctIcon :name="failed ? 'alert' : 'sync'" :class="{ [$style.spin]: dashboard.syncing }" />
    <span class="t-caption">{{ text }}</span>
  </button>
</template>

<style module>
.sync {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  height: 28px;
  padding: 0 var(--space-2);
  border: 0;
  border-radius: var(--radius-md);
  background: transparent;
  color: var(--color-text-subtle);
  font-variant-numeric: tabular-nums;
  transition:
    background-color var(--motion-fast) var(--motion-ease-out),
    color var(--motion-fast) var(--motion-ease-out);
}
.sync:hover {
  background: var(--color-surface-subtle);
  color: var(--color-text);
}
.sync:disabled {
  cursor: progress;
}
.sync--error {
  color: var(--color-state-closed);
}
.spin {
  animation: spin 900ms linear infinite;
}
@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}
</style>

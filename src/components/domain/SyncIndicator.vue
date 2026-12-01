<script setup lang="ts">
import { computed, useTemplateRef } from 'vue'
import { useSpin } from '@/animations'
import OctIcon from '@/components/ui/OctIcon.vue'
import { useDashboard } from '@/queries/useDashboard'
import { absoluteTime, clockTime, relativeTime } from '@/domain/time'
import { useNow } from '@/composables/useNow'
import { useSettingsStore } from '@/stores/settings'

const now = useNow()

const dashboard = useDashboard()
const settings = useSettingsStore()

const failed = computed(() => !!dashboard.error)
const icon = useTemplateRef<HTMLElement>('icon')

useSpin(icon, () => dashboard.syncing)

const text = computed(() => {
  void now.value // re-render as time passes

  if (dashboard.syncing && !dashboard.loaded) return 'Sincronizando…'

  const when = dashboard.lastSyncedAt ? relativeTime(dashboard.lastSyncedAt) : 'Sin sincronizar'
  const err = dashboard.error

  if (!err) return when

  if (err.kind === 'rate-limit') return err.resetAt ? `Límite alcanzado · hasta ${clockTime(err.resetAt)}` : 'Límite alcanzado'

  return `${err.kind === 'offline' ? 'Sin conexión' : 'Error al sincronizar'} · ${when}`
})

const tooltip = computed(() => {
  const parts: string[] = []

  if (dashboard.error) {
    parts.push(
      dashboard.error.kind === 'rate-limit' && dashboard.error.resetAt
        ? `Límite de la API alcanzado, se reinicia a las ${clockTime(dashboard.error.resetAt)}`
        : dashboard.error.message,
    )
  }

  if (dashboard.lastSyncedAt) parts.push(`Última sincronización: ${absoluteTime(dashboard.lastSyncedAt)}`)

  if (dashboard.rateLimit) parts.push(`API: ${dashboard.rateLimit.remaining}/${dashboard.rateLimit.limit} restantes`)

  if (settings.characterShortcuts) parts.push('Pulsa R para actualizar')

  return parts.join('\n')
})
</script>

<template>
  <button
    :class="[$style.sync, { [$style['sync--error']]: failed }]"
    :title="tooltip"
    :aria-label="`Actualizar. ${tooltip}`"
    :disabled="dashboard.syncing"
    @click="dashboard.sync()"
  >
    <span ref="icon" :key="failed ? 'alert' : 'sync'" :class="$style.icon"><OctIcon :name="failed ? 'alert' : 'sync'" /></span>
    <span class="t-caption">{{ text }}</span>
  </button>
</template>

<style module>
.icon {
  display: inline-flex;
}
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
</style>

<script setup lang="ts">
import { computed } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import RadarPing from '@/components/ui/RadarPing.vue'
import type { ClearAttention } from '@/domain/attention'
import type { IconName } from '@/domain/icons'
import { clockTime } from '@/domain/time'
import { useDashboard } from '@/queries/useDashboard'

interface Message {
  icon: IconName
  title: string
  hint?: string
}

const dashboard = useDashboard()

const clearHint = computed(() => {
  const n = dashboard.unreadableSecurityCount

  return n
    ? `Sin CI fallando ni revisiones pendientes. No se han podido leer las alertas de Dependabot en ${n} ${n === 1 ? 'repositorio' : 'repositorios'}.`
    : 'Sin CI fallando, alertas urgentes de Dependabot, revisiones pendientes, cambios solicitados ni PRs sin actividad.'
})

const messages = computed<Record<ClearAttention, Message>>(() => ({
  stale: {
    icon: 'check-circle',
    title: dashboard.lastSyncedAt ? `Nada pendiente a las ${clockTime(dashboard.lastSyncedAt)}` : 'Nada pendiente en los últimos datos',
    hint: 'La última sincronización falló; puede haber cambios sin ver.',
  },
  incomplete: { icon: 'alert', title: 'Sin pendientes en los datos disponibles' },
  checking: { icon: 'shield', title: 'Comprobando alertas de seguridad…', hint: 'Sin otros pendientes por ahora.' },
  snoozed: { icon: 'bell-slash', title: 'Sin pendientes nuevos', hint: 'Lo pospuesto volverá a aparecer cuando cambie.' },
  clear: { icon: 'check-circle', title: 'Todo en orden', hint: clearHint.value },
}))

const message = computed(() => messages.value[dashboard.clearAttention])
</script>

<template>
  <div :class="$style.clear">
    <span :class="[$style.icon, dashboard.clearAttention === 'clear' ? $style.ok : 'subtle']">
      <AppIcon :name="message.icon" :size="16" />
      <RadarPing v-if="dashboard.clearAttention === 'clear'" trigger="clear" />
    </span>
    <span class="t-title" :class="$style.title">{{ message.title }}</span>
    <span v-if="message.hint" class="t-body-sm muted">{{ message.hint }}</span>
  </div>
</template>

<style module>
.clear {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  padding: var(--space-4);
}
.icon {
  position: relative;
  display: inline-flex;
  flex-shrink: 0;
}
.ok {
  color: var(--color-state-ok);
}
.title {
  flex-shrink: 0;
}
</style>

<script setup lang="ts">
import { computed } from 'vue'
import { vPress } from '@/animations'
import AppIcon from '@/components/ui/AppIcon.vue'
import { useAppUpdate } from '@/queries/useAppUpdate'
import { vTooltip } from '@/directives/tooltip'

const { version, installing, failed, percent, install } = useAppUpdate()

const label = computed(() => {
  if (installing.value) return percent.value === null ? 'Instalando…' : `Descargando ${percent.value}%`

  if (failed.value) return 'Reintentar actualización'

  return `Actualizar a v${version.value}`
})
</script>

<template>
  <button
    v-if="version"
    v-press
    class="t-body-sm"
    :class="[$style.update, { [$style['update--error']]: failed }]"
    :disabled="installing"
    v-tooltip="failed ? 'No se pudo instalar la actualización' : `Instalar Repo Radar ${version} y reiniciar`"
    @click="install()"
  >
    <AppIcon :name="failed ? 'alert' : 'download'" :size="14" />
    <span aria-live="polite">{{ label }}</span>
  </button>
</template>

<style module>
.update {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  height: 28px;
  padding: 0 var(--space-3);
  border: 0;
  border-radius: var(--radius-full);
  background: var(--color-signal);
  color: var(--color-on-signal);
  white-space: nowrap;
  transition: opacity var(--motion-fast) var(--motion-ease-out);
}
.update:hover {
  opacity: 0.9;
}
.update:disabled {
  cursor: progress;
}
.update--error {
  background: var(--color-state-alert-container);
  color: var(--color-state-alert);
}
</style>

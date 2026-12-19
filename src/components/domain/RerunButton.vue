<script setup lang="ts">
import { computed, useTemplateRef } from 'vue'
import { useSpin } from '@/animations'
import AppIcon from '@/components/ui/AppIcon.vue'
import RowIconButton from '@/components/ui/RowIconButton.vue'
import type { RerunMode } from '@/domain/runs'
import type { WorkflowRun } from '@/domain/types'
import { useRerunWorkflowRun, useWorkflowRerunStatus } from '@/queries/github'
import { useRowFocusHandoff } from '@/composables/useRowFocusHandoff'
import { vTooltip } from '@/directives/tooltip'

const props = defineProps<{ run: WorkflowRun; mode: RerunMode; labelled?: boolean }>()

const { mutate, isPending, error } = useRerunWorkflowRun(() => props.run)
const status = useWorkflowRerunStatus(() => props.run)
const button = useTemplateRef<HTMLButtonElement | InstanceType<typeof RowIconButton>>('button')
const icon = useTemplateRef<HTMLElement>('icon')

const label = computed(() => {
  if (status.value === 'success') return 'Relanzamiento solicitado'

  if (error.value) return `No se pudo relanzar: ${error.value.message}`

  return props.mode === 'failed' ? 'Relanzar jobs fallidos' : 'Relanzar ejecución'
})

const text = computed(() => (error.value ? 'No se pudo relanzar' : label.value))
const unavailable = computed(() => isPending.value || status.value === 'pending' || status.value === 'success')
const state = computed(() => (isPending.value ? 'pending' : error.value ? 'error' : undefined))

function rerun() {
  if (!unavailable.value) mutate({ run: props.run, mode: props.mode })
}

useSpin(icon, isPending)

useRowFocusHandoff(() => {
  const target = button.value

  return target && 'el' in target ? target.el : target
})
</script>

<template>
  <button
    v-if="labelled"
    ref="button"
    :class="$style.labelled"
    :aria-label="label"
    v-tooltip="label"
    :aria-busy="isPending"
    :data-state="state"
    :aria-disabled="unavailable"
    @click.stop="rerun"
  >
    <span ref="icon" :key="label" :class="$style.icon"><AppIcon :name="status === 'success' ? 'check-circle' : error ? 'alert' : 'sync'" :size="16" /></span>
    <span>{{ text }}</span>
  </button>
  <RowIconButton
    v-else
    ref="button"
    :label="label"
    :aria-busy="isPending"
    :data-state="state"
    :aria-disabled="unavailable"
    @click.stop="rerun"
  >
    <span ref="icon" :key="label" :class="$style.icon"><AppIcon :name="status === 'success' ? 'check-circle' : error ? 'alert' : 'sync'" :size="14" /></span>
  </RowIconButton>
</template>

<style module>
.icon {
  display: inline-flex;
}
.labelled {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  height: 28px;
  padding: 0 var(--space-3);
  border: 0;
  border-radius: var(--radius-full);
  background: var(--color-surface-raised);
  box-shadow: var(--shadow-raised);
  color: var(--color-text);
  font-size: var(--type-body-sm-size);
  font-weight: var(--type-body-medium-weight);
  white-space: nowrap;
  transition:
    background-color var(--motion-fast) var(--motion-ease-out),
    color var(--motion-fast) var(--motion-ease-out);
}
.labelled:hover {
  background: color-mix(in srgb, var(--color-surface-raised) 92%, var(--color-text));
}
.labelled[aria-disabled='true'] {
  cursor: default;
}
.labelled[data-state='pending'] {
  cursor: progress;
}
.labelled[data-state='error'] {
  color: var(--color-state-alert);
}
</style>

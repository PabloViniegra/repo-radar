<script setup lang="ts">
import { computed, useTemplateRef } from 'vue'
import { useSpin } from '@/animations'
import AppIcon from '@/components/ui/AppIcon.vue'
import type { RerunMode } from '@/domain/runs'
import type { WorkflowRun } from '@/domain/types'
import { useRerunWorkflowRun, useWorkflowRerunStatus } from '@/queries/github'
import { useRowFocusHandoff } from '@/composables/useRowFocusHandoff'

const props = defineProps<{ run: WorkflowRun; mode: RerunMode }>()

const { mutate, isPending, error } = useRerunWorkflowRun(() => props.run)
const status = useWorkflowRerunStatus(() => props.run)
const button = useTemplateRef<HTMLButtonElement>('button')
const icon = useTemplateRef<HTMLElement>('icon')

const label = computed(() => {
  if (status.value === 'success') return 'Relanzamiento solicitado'

  if (error.value) return `No se pudo relanzar: ${error.value.message}`

  return props.mode === 'failed' ? 'Relanzar jobs fallidos' : 'Relanzar ejecución'
})

const unavailable = computed(() => isPending.value || status.value === 'pending' || status.value === 'success')
const state = computed(() => (isPending.value ? 'pending' : error.value ? 'error' : undefined))

function rerun() {
  if (!unavailable.value) mutate({ run: props.run, mode: props.mode })
}

useSpin(icon, isPending)

useRowFocusHandoff(button)
</script>

<template>
  <button
    ref="button"
    :aria-label="label"
    :title="label"
    :aria-busy="isPending"
    :data-state="state"
    :aria-disabled="unavailable"
    @click.stop="rerun"
  >
    <span ref="icon" :key="label" :class="$style.icon"><AppIcon :name="status === 'success' ? 'check-circle' : error ? 'alert' : 'sync'" :size="14" /></span>
  </button>
</template>

<style module>
.icon {
  display: inline-flex;
}
</style>

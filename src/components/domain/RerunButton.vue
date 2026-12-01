<script setup lang="ts">
import { computed, onBeforeUnmount, useTemplateRef } from 'vue'
import { useSpin } from '@/animations'
import AppIcon from '@/components/ui/AppIcon.vue'
import type { RerunMode } from '@/domain/runs'
import type { WorkflowRun } from '@/domain/types'
import { useRerunWorkflowRun } from '@/queries/github'

const props = defineProps<{ run: WorkflowRun; mode: RerunMode }>()

const { mutate, isPending, error } = useRerunWorkflowRun()
const button = useTemplateRef<HTMLButtonElement>('button')
const icon = useTemplateRef<HTMLElement>('icon')

const label = computed(() => {
  if (error.value) return `No se pudo relanzar: ${error.value.message}`

  return props.mode === 'failed' ? 'Relanzar jobs fallidos' : 'Relanzar ejecución'
})

const state = computed(() => (isPending.value ? 'pending' : error.value ? 'error' : undefined))

function rerun() {
  if (!isPending.value) mutate({ run: props.run, mode: props.mode })
}

useSpin(icon, isPending)

// A successful rerun queues the run and unmounts this button; keep keyboard focus on the row.
onBeforeUnmount(() => {
  if (button.value && document.activeElement === button.value) {
    button.value.parentElement?.querySelector<HTMLElement>('[data-row]')?.focus()
  }
})
</script>

<template>
  <button
    ref="button"
    :aria-label="label"
    :title="label"
    :aria-busy="isPending"
    :data-state="state"
    :aria-disabled="isPending"
    @click.stop="rerun"
  >
    <span ref="icon" :key="error ? 'alert' : 'sync'" :class="$style.icon"><AppIcon :name="error ? 'alert' : 'sync'" :size="14" /></span>
  </button>
</template>

<style module>
.icon {
  display: inline-flex;
}
</style>

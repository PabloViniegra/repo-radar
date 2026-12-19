<script setup lang="ts">
import { computed, useTemplateRef } from 'vue'
import RowIconButton from '@/components/ui/RowIconButton.vue'
import type { PullRequest } from '@/domain/types'
import { AUTO_MERGE_REQUIREMENTS } from '@/domain/prs'
import { useEnableAutoMerge } from '@/queries/github'
import { useRowFocusHandoff } from '@/composables/useRowFocusHandoff'

const props = defineProps<{ pr: PullRequest }>()

const { mutate, isPending, error } = useEnableAutoMerge()
const button = useTemplateRef<InstanceType<typeof RowIconButton>>('button')

useRowFocusHandoff(() => button.value?.el ?? null)

const label = computed(() => {
  if (error.value) return `No se pudo activar el auto-merge: ${error.value.message}. ${AUTO_MERGE_REQUIREMENTS}`

  return `Activar auto-merge en #${props.pr.number}. GitHub fusionará cuando pasen los checks obligatorios. ${AUTO_MERGE_REQUIREMENTS}`
})

const state = computed(() => (isPending.value ? 'pending' : error.value ? 'error' : undefined))

function enable(): void {
  if (!isPending.value) mutate(props.pr)
}
</script>

<template>
  <RowIconButton
    ref="button"
    :icon="error ? 'alert' : 'git-merge'"
    :label="label"
    :aria-busy="isPending"
    :data-state="state"
    :aria-disabled="isPending"
    @click.stop="enable"
  />
</template>

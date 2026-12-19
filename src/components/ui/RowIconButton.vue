<script setup lang="ts">
import { useTemplateRef } from 'vue'
import AppIcon from './AppIcon.vue'
import type { IconName } from '@/domain/icons'
import { vTooltip } from '@/directives/tooltip'

defineProps<{
  icon?: IconName
  label: string
  hint?: string
  active?: boolean
}>()

const el = useTemplateRef<HTMLButtonElement>('el')

defineExpose({ el })
</script>

<template>
  <button
    ref="el"
    type="button"
    :class="[$style.btn, { [$style.active]: active }]"
    :aria-label="label"
    v-tooltip="hint ?? label"
  >
    <slot><AppIcon v-if="icon" :name="icon" :size="14" /></slot>
  </button>
</template>

<style module>
.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border: 0;
  border-radius: var(--radius-full);
  background: transparent;
  color: var(--color-text-subtle);
}
.active {
  color: var(--color-text);
}
.btn[aria-disabled='true'] {
  cursor: progress;
}
.btn[data-state='error'] {
  color: var(--color-state-alert);
}
.btn:hover {
  background: var(--color-surface);
  color: var(--color-text);
}
</style>

<script setup lang="ts">
import { useTemplateRef } from 'vue'
import { pulse as pulseLoop, useAnimation } from '@/animations'
import type { UiState } from '@/domain/state'

const props = defineProps<{ state: UiState; pulse?: boolean; label?: string }>()

const dot = useTemplateRef<HTMLElement>('dot')

useAnimation(dot, (el, reduced) => {
  if (props.pulse && !reduced) pulseLoop(el)
}, () => props.pulse)
</script>

<template>
  <span
    ref="dot"
    :class="[$style.dot, $style[`dot--${state}`]]"
    role="img"
    :aria-label="label"
    :title="label"
  />
</template>

<style module>
.dot {
  display: inline-block;
  flex-shrink: 0;
  width: 8px;
  height: 8px;
  border-radius: var(--radius-full);
  background: var(--color-state-draft);
}
.dot--open {
  background: var(--color-state-open);
}
.dot--merged {
  background: var(--color-state-merged);
}
.dot--closed {
  background: var(--color-state-closed);
}
.dot--pending {
  background: var(--color-state-pending);
}
.dot--info {
  background: var(--color-state-info);
}
</style>

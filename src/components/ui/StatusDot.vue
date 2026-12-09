<script setup lang="ts">
import { useTemplateRef } from 'vue'
import { pulse as pulseLoop, useAnimation } from '@/animations'
import type { UiState } from '@/domain/state'
import { vTooltip } from '@/directives/tooltip'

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
    :role="label ? 'img' : undefined"
    :aria-label="label"
    :aria-hidden="label ? undefined : 'true'"
    v-tooltip="label"
  />
</template>

<style module>
.dot {
  display: inline-block;
  flex-shrink: 0;
  width: 10px;
  height: 10px;
  border-radius: var(--radius-full);
  background: var(--color-surface-raised);
  box-shadow: var(--shadow-control);
}
.dot--ok {
  background: var(--color-state-ok);
  box-shadow: none;
}
.dot--done {
  background: var(--color-state-done);
  box-shadow: none;
}
.dot--alert {
  background: var(--color-state-alert);
  box-shadow: 0 0 0 3px var(--color-state-alert-container);
}
.dot--caution {
  background: var(--color-state-caution);
  box-shadow: none;
}
</style>

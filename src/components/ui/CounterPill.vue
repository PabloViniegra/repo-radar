<script setup lang="ts">
import { ref, watch } from 'vue'
import { rollIn, rollOut, transitionHooks } from '@/animations'
import type { UiState } from '@/domain/state'

const props = defineProps<{ value: number; state?: UiState }>()

const direction = ref<1 | -1>(1)
const roll = transitionHooks((el) => rollIn(el, direction.value), (el) => rollOut(el, direction.value))

watch(() => props.value, (next, previous) => (direction.value = next < previous ? -1 : 1), { flush: 'sync' })
</script>

<template>
  <span :class="[$style.counter, state && value > 0 ? $style[`counter--${state}`] : null]" :data-state="state && value > 0 ? state : undefined">
    <Transition v-bind="roll">
      <span :key="value" :class="$style.digits">{{ value }}</span>
    </Transition>
  </span>
</template>

<style module>
.counter {
  display: inline-grid;
  place-items: center;
  overflow: hidden;
  min-width: 16px;
  height: 16px;
  padding: 0 var(--space-1);
  border-radius: var(--radius-full);
  background: var(--color-background);
  color: var(--color-text-muted);
  font-family: var(--font-mono);
  font-size: var(--type-mono-sm-size);
  line-height: var(--type-mono-sm-line);
  font-variant-numeric: tabular-nums;
}
.digits {
  grid-area: 1 / 1;
}
.counter--ok {
  background: var(--color-state-ok-container);
  color: var(--color-state-ok);
}
.counter--done {
  background: var(--color-state-done-container);
  color: var(--color-state-done);
}
.counter--alert {
  background: var(--color-state-alert-container);
  color: var(--color-state-alert);
}
.counter--caution {
  background: var(--color-state-caution-container);
  color: var(--color-state-caution);
}
.counter--idle {
  background: var(--color-state-idle-container);
  color: var(--color-state-idle);
}
</style>

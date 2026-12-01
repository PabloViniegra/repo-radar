<script setup lang="ts">
import type { UiState } from '@/domain/state'

defineProps<{ value: number; state?: UiState }>()
</script>

<template>
  <span :class="[$style.counter, state && value > 0 ? $style[`counter--${state}`] : null]" :data-state="state && value > 0 ? state : undefined">{{ value }}</span>
</template>

<style module>
.counter {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 20px;
  height: 18px;
  padding: 0 6px;
  border-radius: var(--radius-full);
  background: var(--color-surface-muted);
  color: var(--color-text-muted);
  font-size: var(--type-caption-size);
  line-height: var(--type-caption-line);
  font-weight: var(--type-body-medium-weight);
  font-variant-numeric: tabular-nums;
}
.counter--open {
  background: var(--color-state-open-container);
  color: var(--color-state-open);
}
.counter--merged {
  background: var(--color-state-merged-container);
  color: var(--color-state-merged);
}
.counter--closed {
  background: var(--color-state-closed-container);
  color: var(--color-state-closed);
}
.counter--pending {
  background: var(--color-state-pending-container);
  color: var(--color-state-pending);
}
.counter--draft {
  background: var(--color-state-draft-container);
  color: var(--color-state-draft);
}
.counter--info {
  background: var(--color-state-info-container);
  color: var(--color-state-info);
}
</style>

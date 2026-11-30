<script setup lang="ts">
import type { UiState } from '@/domain/state'

defineProps<{ state: UiState; pulse?: boolean; label?: string }>()
</script>

<template>
  <span
    :class="[$style.dot, $style[`dot--${state}`], { [$style['dot--pulse']]: pulse }]"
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
.dot--pulse {
  animation: pulse var(--motion-pulse) ease-in-out infinite;
}
@keyframes pulse {
  0%,
  100% {
    opacity: 1;
  }
  50% {
    opacity: 0.4;
  }
}
</style>

<script setup lang="ts">
import { RouterLink } from 'vue-router'
import type { UiState } from '@/domain/state'

defineProps<{ label: string; value: number; to: string; state?: UiState }>()
</script>

<template>
  <RouterLink :to="to" :class="$style.tile">
    <span class="t-label-caps muted">{{ label }}</span>
    <span class="t-display" :class="value === 0 ? $style.zero : state ? $style[`v-${state}`] : null">{{ value }}</span>
  </RouterLink>
</template>

<style module>
.tile {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
  padding: var(--space-4) var(--space-5);
  color: var(--color-text);
  text-decoration: none;
  transition: background-color var(--motion-fast) var(--motion-ease-out);
}
.tile:hover {
  background: var(--color-surface-subtle);
}
.tile:focus-visible {
  outline-offset: -2px;
  border-radius: 0;
}
.tile .t-display {
  transition: color var(--motion-base) var(--motion-ease-out);
}
.zero {
  color: var(--color-text-subtle);
}
.v-closed {
  color: var(--color-state-closed);
}
.v-pending {
  color: var(--color-state-pending);
}
.v-open {
  color: var(--color-state-open);
}
.v-merged {
  color: var(--color-state-merged);
}
</style>

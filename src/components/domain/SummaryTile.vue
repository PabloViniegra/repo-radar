<script setup lang="ts">
import { RouterLink } from 'vue-router'
import type { UiState } from '@/domain/state'

defineProps<{ label: string; value: number; to: string; state?: UiState }>()
</script>

<template>
  <RouterLink :to="to" class="card" :class="$style.tile">
    <span class="t-label-caps muted">{{ label }}</span>
    <span class="t-display" :class="state && value > 0 ? $style[`v-${state}`] : null">{{ value }}</span>
  </RouterLink>
</template>

<style module>
.tile {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  padding: var(--space-4);
  color: var(--color-text);
  text-decoration: none;
  transition: border-color var(--motion-fast) var(--motion-ease-out);
}
.tile:hover {
  border-color: var(--color-border-strong);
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

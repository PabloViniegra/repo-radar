<script setup lang="ts">
import { RouterLink } from 'vue-router'
import type { UiState } from '@/domain/state'

export interface AttentionCount {
  id: string
  value: number
  label: string
  to?: string
  state?: UiState
}

defineProps<{ counts: AttentionCount[] }>()

defineEmits<{ showFailing: [] }>()
</script>

<template>
  <nav :class="$style.counts" aria-label="Totales">
    <component
      :is="c.to ? RouterLink : 'button'"
      v-for="c in counts"
      :key="c.id"
      v-bind="c.to ? { to: c.to } : { type: 'button', onClick: () => $emit('showFailing') }"
      class="t-body-sm"
      :class="[$style.count, { [$style.zero]: c.value === 0 }]"
    >
      <span :class="[$style.value, c.value > 0 && c.state && $style[`v-${c.state}`]]">{{ c.value }}</span>
      {{ c.label }}
    </component>
  </nav>
</template>

<style module>
.counts {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-1) var(--space-4);
}
.count {
  display: inline-flex;
  align-items: baseline;
  gap: var(--space-1);
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--color-text-muted);
  text-decoration: none;
  transition: color var(--motion-fast) var(--motion-ease-out);
}
.count:hover {
  color: var(--color-text);
}
.value {
  color: var(--color-text);
  font-weight: var(--type-body-medium-weight);
  font-variant-numeric: tabular-nums;
}
.zero,
.zero .value {
  color: var(--color-text-subtle);
}
.v-closed {
  color: var(--color-state-closed);
}
.v-pending {
  color: var(--color-state-pending);
}
</style>

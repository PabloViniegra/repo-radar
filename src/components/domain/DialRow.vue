<script setup lang="ts">
import { RouterLink } from 'vue-router'
import type { Dial } from '@/domain/dials'

defineProps<{ dials: Dial[]; loading?: boolean }>()
</script>

<template>
  <div v-if="loading" :class="[$style.strip, $style.placeholder]" aria-hidden="true" />
  <nav v-else :class="$style.strip" aria-label="Totales">
    <RouterLink v-for="d in dials" :key="d.id" :to="d.to" :aria-label="d.label" :class="$style.total">
      <span class="t-headline-md" :class="[$style.value, { [$style.zero]: !d.value }]">{{ d.value ?? '—' }}</span>
      <span :class="$style.text">
        <span class="t-title truncate">{{ d.title }}</span>
        <span class="t-body-sm muted truncate">{{ d.caption }}</span>
      </span>
    </RouterLink>
  </nav>
</template>

<style module>
.strip {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-1);
  padding: var(--space-1);
  border-radius: var(--radius-xl);
  background: var(--color-surface);
}
.placeholder {
  block-size: calc(var(--size-rail-button) + 4 * var(--space-1) + 2 * var(--space-2));
}
.total {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  min-width: 0;
  min-block-size: calc(var(--size-rail-button) + 2 * var(--space-2));
  padding: var(--space-2) var(--space-3);
  border-radius: var(--radius-lg);
  color: var(--color-text);
  text-decoration: none;
  transition: background-color var(--motion-fast) var(--motion-ease-out);
}
.total:hover {
  background: var(--color-surface-raised);
}
.value {
  flex-shrink: 0;
  min-inline-size: var(--size-rail-button);
  font-variant-numeric: tabular-nums;
  text-align: center;
}
.zero {
  color: var(--color-text-subtle);
}
.text {
  display: flex;
  flex-direction: column;
  min-width: 0;
}
</style>

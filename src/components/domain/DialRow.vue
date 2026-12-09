<script setup lang="ts">
import { RouterLink } from 'vue-router'
import DialRing from '@/components/ui/DialRing.vue'
import type { Dial } from '@/domain/dials'

defineProps<{ dials: Dial[]; loading?: boolean }>()

defineEmits<{ showFailing: [] }>()
</script>

<template>
  <div v-if="loading" :class="[$style.strip, $style.placeholder]" aria-hidden="true" />
  <nav v-else :class="$style.strip" aria-label="Totales">
    <component
      :is="d.to ? RouterLink : 'button'"
      v-for="d in dials"
      :key="d.id"
      v-bind="d.to ? { to: d.to } : { type: 'button', onClick: () => $emit('showFailing') }"
      :aria-label="d.label"
      :class="[$style.total, { [$style.lead]: d.lead }]"
    >
      <DialRing v-if="d.lead && d.fill !== null" :value="d.value" :fill="d.fill" :state="d.state" />
      <span v-else class="t-headline-md" :class="[$style.value, { [$style.zero]: !d.value, [$style[`value--${d.state}`]]: d.lead && d.state }]">{{ d.value ?? '—' }}</span>
      <span :class="$style.text">
        <span class="t-title truncate">{{ d.title }}</span>
        <span class="t-body-sm muted truncate">{{ d.caption }}</span>
      </span>
    </component>
  </nav>
</template>

<style module>
.strip {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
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
  border: 0;
  border-radius: var(--radius-lg);
  background: transparent;
  color: var(--color-text);
  text-align: left;
  text-decoration: none;
  transition: background-color var(--motion-fast) var(--motion-ease-out);
}
.total:hover,
.lead {
  background: var(--color-surface-raised);
}
.lead {
  box-shadow: var(--shadow-raised);
}
.value {
  flex-shrink: 0;
  min-inline-size: var(--size-rail-button);
  font-variant-numeric: tabular-nums;
  text-align: center;
}
.value--caution {
  color: var(--color-state-caution);
}
.value--alert {
  color: var(--color-state-alert);
}
.zero {
  color: var(--color-text-subtle);
}
.text {
  display: flex;
  flex-direction: column;
  min-width: 0;
}
@container content (max-width: 880px) {
  .strip {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .placeholder {
    block-size: calc(2 * var(--size-rail-button) + 5 * var(--space-1) + 4 * var(--space-2));
  }
}
</style>

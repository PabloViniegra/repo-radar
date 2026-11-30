<script setup lang="ts">
import OctIcon from './OctIcon.vue'
import type { StateMeta } from '@/domain/state'

withDefaults(defineProps<{ meta: StateMeta; compact?: boolean; text?: string }>(), { compact: false })
</script>

<template>
  <span
    v-if="compact"
    :class="[$style['badge-icon'], $style[`s-${meta.state}`]]"
    :title="text ?? meta.label"
  >
    <OctIcon :name="meta.icon" :size="16" :label="text ?? meta.label" />
  </span>
  <span v-else :class="[$style.badge, $style[`s-${meta.state}`]]">
    <OctIcon :name="meta.icon" :size="14" />
    <span>{{ text ?? meta.label }}</span>
  </span>
</template>

<style module>
.badge {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  height: 22px;
  padding: 0 var(--space-2);
  border-radius: var(--radius-full);
  border: 1px solid color-mix(in srgb, var(--c) 40%, transparent);
  background: var(--c-bg);
  color: var(--c);
  font-size: var(--type-caption-size);
  line-height: var(--type-caption-line);
  font-weight: var(--type-body-medium-weight);
  white-space: nowrap;
}
.badge-icon {
  display: inline-flex;
  color: var(--c);
}
.s-open {
  --c: var(--color-state-open);
  --c-bg: var(--color-state-open-container);
}
.s-merged {
  --c: var(--color-state-merged);
  --c-bg: var(--color-state-merged-container);
}
.s-closed {
  --c: var(--color-state-closed);
  --c-bg: var(--color-state-closed-container);
}
.s-pending {
  --c: var(--color-state-pending);
  --c-bg: var(--color-state-pending-container);
}
.s-draft {
  --c: var(--color-state-draft);
  --c-bg: var(--color-state-draft-container);
}
.s-info {
  --c: var(--color-state-info);
  --c-bg: var(--color-state-info-container);
}
</style>

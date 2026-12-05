<script setup lang="ts">
import AppIcon from './AppIcon.vue'
import type { StateMeta } from '@/domain/state'
import { vTooltip } from '@/directives/tooltip'

withDefaults(defineProps<{ meta: StateMeta; compact?: boolean; text?: string }>(), { compact: false })
</script>

<template>
  <AppIcon
    v-if="compact"
    :class="[$style.compact, $style[`s-${meta.state}`]]"
    :name="meta.icon"
    :size="16"
    :label="text ?? meta.label"
    v-tooltip="text ?? meta.label"
  />
  <span v-else :class="[$style.badge, $style[`s-${meta.state}`]]">
    <AppIcon :name="meta.icon" :size="14" />
    <span>{{ text ?? meta.label }}</span>
  </span>
</template>

<style module>
.badge {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  height: 22px;
  padding: 0 10px;
  border-radius: var(--radius-full);
  background: var(--c-bg);
  color: var(--c);
  font-size: var(--type-caption-size);
  line-height: var(--type-caption-line);
  font-weight: var(--type-body-medium-weight);
  white-space: nowrap;
}
.compact {
  flex-shrink: 0;
  color: var(--c);
}
.s-ok {
  --c: var(--color-state-ok);
  --c-bg: var(--color-state-ok-container);
}
.s-done {
  --c: var(--color-state-done);
  --c-bg: var(--color-state-done-container);
}
.s-alert {
  --c: var(--color-state-alert);
  --c-bg: var(--color-state-alert-container);
}
.s-caution {
  --c: var(--color-state-caution);
  --c-bg: var(--color-state-caution-container);
}
.s-idle {
  --c: var(--color-state-idle);
  --c-bg: var(--color-state-idle-container);
}
</style>

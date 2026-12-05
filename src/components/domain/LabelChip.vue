<script setup lang="ts">
import { computed } from 'vue'
import { labelSwatch } from '@/domain/color'
import { vTooltip } from '@/directives/tooltip'

const props = defineProps<{ name: string; color: string }>()

const swatch = computed(() => labelSwatch(props.color))
</script>

<template>
  <span :class="$style.label" v-tooltip="name">
    <span :class="$style.swatch" :style="swatch ? { background: swatch } : undefined" aria-hidden="true" />
    <span class="truncate">{{ name }}</span>
  </span>
</template>

<style module>
.label {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  max-width: 140px;
  height: 20px;
  padding: 0 var(--space-2);
  border-radius: var(--radius-full);
  background: var(--color-surface);
  color: var(--color-text-muted);
  font-size: var(--type-caption-size);
  line-height: var(--type-caption-line);
  font-weight: var(--type-caption-weight);
}
.swatch {
  flex-shrink: 0;
  width: 8px;
  height: 8px;
  border-radius: var(--radius-sm);
  background: var(--color-state-idle);
}
</style>

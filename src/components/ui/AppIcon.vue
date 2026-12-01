<script setup lang="ts">
import { computed } from 'vue'
import type { IconName } from '@/domain/icons'
import { icons } from './icons'

const props = withDefaults(defineProps<{ name: IconName; size?: number; label?: string }>(), { size: 16 })

const svg = computed(() => icons[props.name])
</script>

<template>
  <span
    :class="$style.icon"
    :style="{ width: `${size}px`, height: `${size}px` }"
    :role="label ? 'img' : undefined"
    :aria-label="label"
    :aria-hidden="label ? undefined : 'true'"
    v-html="svg"
  />
</template>

<style module>
.icon {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
}
.icon :global(svg) {
  display: block;
  width: 100%;
  height: 100%;
}
</style>

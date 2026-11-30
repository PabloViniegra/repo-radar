<script setup lang="ts">
import { computed } from 'vue'
import octicons from '@primer/octicons'

const props = withDefaults(defineProps<{ name: string; size?: number; label?: string }>(), { size: 16 })

const svg = computed(() => {
  const icon = octicons[props.name]

  if (!icon) {
    if (import.meta.env.DEV) console.warn(`[OctIcon] unknown icon "${props.name}"`)

    return ''
  }

  return icon.toSVG({ width: props.size, height: props.size })
})
</script>

<template>
  <span
    :class="$style['octicon-wrap']"
    :style="{ width: `${size}px`, height: `${size}px` }"
    :role="label ? 'img' : undefined"
    :aria-label="label"
    :aria-hidden="label ? undefined : 'true'"
    v-html="svg"
  />
</template>

<style module>
.octicon-wrap {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
}
.octicon-wrap :global(svg) {
  fill: currentColor;
  display: block;
}
</style>

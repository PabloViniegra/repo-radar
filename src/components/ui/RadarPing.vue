<script setup lang="ts">
import { useTemplateRef } from 'vue'
import { ping, useAnimation } from '@/animations'

const props = defineProps<{ trigger: string | number | null }>()

const ring = useTemplateRef<HTMLElement>('ring')

useAnimation(ring, (el, reduced) => {
  if (props.trigger !== null && !reduced) ping(el)
}, () => props.trigger)
</script>

<template>
  <span :class="$style.anchor" aria-hidden="true">
    <span ref="ring" :class="$style.ring" />
  </span>
</template>

<style module>
.anchor {
  position: absolute;
  inset: 0;
  pointer-events: none;
}
.ring {
  position: absolute;
  inset: 0;
  border-radius: var(--radius-full);
  border: 1.5px solid currentColor;
  opacity: 0;
}
</style>

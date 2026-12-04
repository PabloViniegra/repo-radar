<script setup lang="ts">
import { onBeforeUnmount, onMounted, useTemplateRef, watch } from 'vue'
import { arcTo, killAnimations } from '@/animations'
import type { UiState } from '@/domain/state'

const props = defineProps<{ value: number | null; fill: number; state?: UiState }>()

const arc = useTemplateRef<SVGCircleElement>('arc')

function place(instant: boolean) {
  if (arc.value) arcTo(arc.value, 100 - Math.min(1, Math.max(0, props.fill)) * 100, instant)
}

watch(() => props.fill, () => place(false))

onMounted(() => place(true))

onBeforeUnmount(() => {
  if (arc.value) killAnimations(arc.value)
})
</script>

<template>
  <span :class="$style.ring" aria-hidden="true">
    <svg viewBox="0 0 76 76" :class="$style.svg">
      <circle cx="38" cy="38" r="33" pathLength="100" :class="$style.track" />
      <circle ref="arc" cx="38" cy="38" r="33" pathLength="100" :class="[$style.arc, state && $style[`arc--${state}`], { [$style.empty]: !fill }]" />
    </svg>
    <span class="t-headline-md" :class="[$style.value, { [$style.zero]: !value }]">{{ value ?? '—' }}</span>
  </span>
</template>

<style module>
.ring {
  position: relative;
  display: inline-grid;
  place-items: center;
  flex-shrink: 0;
  width: var(--size-rail-button);
  height: var(--size-rail-button);
}
.svg {
  position: absolute;
  inset: 0;
  rotate: -90deg;
}
.track,
.arc {
  fill: none;
  stroke-width: 5;
}
.track {
  stroke: var(--color-surface-sunken);
}
.arc {
  stroke: var(--color-text);
  stroke-dasharray: 100;
  stroke-dashoffset: 100;
  stroke-linecap: round;
}
.arc--alert {
  stroke: var(--color-state-alert);
}
.arc--caution {
  stroke: var(--color-state-caution);
}
.empty {
  visibility: hidden;
}
.value {
  position: relative;
  font-variant-numeric: tabular-nums;
}
.zero {
  color: var(--color-text-subtle);
}
</style>

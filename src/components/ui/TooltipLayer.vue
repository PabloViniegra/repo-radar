<script setup lang="ts">
import { ref, useTemplateRef, watch } from 'vue'
import { fadeOut, tooltipIn, transitionHooks } from '@/animations'
import { placeTooltip, type ActiveTooltip, type TooltipPosition } from '@/domain/tooltip'

const props = defineProps<{ id: string; tip: ActiveTooltip | null }>()

const el = useTemplateRef<HTMLElement>('el')

// The fading tooltip drops its id so aria-describedby resolves to the one replacing it.
const transition = { ...transitionHooks(tooltipIn, fadeOut), onBeforeLeave: (node: Element) => node.removeAttribute('id') }
const position = ref<TooltipPosition | null>(null)

watch(
  [() => props.tip, el],
  ([tip, node]) => {
    if (!tip || !node) return
    const size = { width: node.offsetWidth, height: node.offsetHeight }
    position.value = placeTooltip(tip.anchor.getBoundingClientRect(), size, { width: window.innerWidth, height: window.innerHeight }, tip.side)
  },
  { flush: 'post' },
)
</script>

<template>
  <Transition v-bind="transition">
    <div
      v-if="tip"
      :id="id"
      ref="el"
      role="tooltip"
      class="t-caption"
      :class="$style.tooltip"
      :style="position ? { top: `${position.top}px`, left: `${position.left}px` } : { visibility: 'hidden' }"
    >{{ tip.text }}</div>
  </Transition>
</template>

<style module>
.tooltip {
  position: fixed;
  top: 0;
  left: 0;
  z-index: 110;
  width: max-content;
  max-width: 320px;
  padding: var(--space-2);
  border-radius: var(--radius-md);
  background: var(--color-tooltip);
  color: var(--color-on-tooltip);
  white-space: pre-line;
  overflow-wrap: anywhere;
  pointer-events: none;
}
</style>

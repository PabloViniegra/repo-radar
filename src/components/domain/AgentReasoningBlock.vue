<script setup lang="ts">
import { useTemplateRef } from 'vue'
import { pulse, useAnimation } from '@/animations'
import AppIcon from '@/components/ui/AppIcon.vue'

const props = defineProps<{
  text: string
  streaming: boolean
}>()

const labelEl = useTemplateRef<HTMLElement>('labelEl')

useAnimation(
  labelEl,
  (el, reduced) => {
    if (props.streaming && !reduced) pulse(el)
  },
  () => props.streaming,
)
</script>

<template>
  <details :class="$style.reasoning" :open="streaming">
    <summary :class="$style.summary">
      <AppIcon name="sparkle-fill" :size="12" :class="streaming ? $style['icon-active'] : 'subtle'" />
      <span ref="labelEl" class="t-caption" :class="streaming ? $style['label-active'] : 'subtle'">
        {{ streaming ? 'Razonando…' : 'Razonamiento' }}
      </span>
    </summary>
    <p class="t-caption muted selectable" :class="$style.body">{{ text }}</p>
  </details>
</template>

<style module>
.reasoning {
  border-left: 2px solid var(--color-border-strong);
  padding-left: var(--space-2);
}
.summary {
  display: flex;
  align-items: center;
  gap: var(--space-1);
  cursor: pointer;
  list-style: none;
}
.icon-active {
  color: var(--color-text-muted);
}
.label-active {
  color: var(--color-text-muted);
}
.body {
  margin-top: var(--space-1);
  white-space: pre-wrap;
  word-break: break-word;
}
</style>

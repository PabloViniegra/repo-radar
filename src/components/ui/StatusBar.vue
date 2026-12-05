<script setup lang="ts">
import { useTemplateRef } from 'vue'
import { growIn, useAnimation } from '@/animations'
import { vTooltip } from '@/directives/tooltip'
import type { StatusBarEntry } from '@/domain/runs'

defineProps<{ label: string; entries: StatusBarEntry[]; currentId?: string }>()

const bars = useTemplateRef<HTMLElement>('bars')

useAnimation(bars, (el, reduced) => {
  if (!reduced) growIn(el.children)
})
</script>

<template>
  <span ref="bars" role="img" :aria-label="label" :class="$style.bars">
    <span
      v-for="entry in entries"
      :key="entry.id"
      v-tooltip="entry.tooltip"
      :class="[$style.bar, $style[`bar--${entry.state}`], { [$style.current]: entry.id === currentId }]"
    />
  </span>
</template>

<style module>
.bars {
  display: inline-flex;
  align-items: flex-end;
  justify-content: flex-end;
  gap: 2px;
  width: 58px;
  height: 16px;
  flex-shrink: 0;
}
.bar {
  width: 4px;
  height: 10px;
  border-radius: var(--radius-full);
  background: var(--color-state-idle);
}
.current {
  height: 16px;
}
.bar--ok {
  background: var(--color-state-ok);
}
.bar--done {
  background: var(--color-state-done);
}
.bar--alert {
  background: var(--color-state-alert);
}
.bar--caution {
  background: var(--color-state-caution);
}
</style>

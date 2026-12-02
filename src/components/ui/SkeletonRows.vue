<script setup lang="ts">
import { useTemplateRef } from 'vue'
import { duration, pulse, shimmer, useAnimation } from '@/animations'

const props = withDefaults(defineProps<{ rows?: number }>(), { rows: 6 })

const root = useTemplateRef<HTMLElement>('root')

useAnimation(root, (el, reduced) => {
  if (reduced) {
    pulse(el.children)

    return
  }

  const stagger = duration('shimmer-stagger')

  Array.from(el.children, (row, i) => shimmer(row.querySelectorAll('[data-shimmer]'), i * stagger))
}, () => props.rows)
</script>

<template>
  <div ref="root" class="panel list" aria-busy="true" aria-label="Cargando">
    <div v-for="i in rows" :key="i" class="row">
      <span :class="[$style.sk, $style['sk-dot']]"><span data-shimmer :class="$style.glow" /></span>
      <span :class="$style.sk" :style="{ width: `${140 + ((i * 53) % 120)}px` }"><span data-shimmer :class="$style.glow" /></span>
      <span :class="[$style.sk, $style['sk-sm']]"><span data-shimmer :class="$style.glow" /></span>
      <span :class="$style.spacer" />
      <span :class="[$style.sk, $style['sk-sm']]"><span data-shimmer :class="$style.glow" /></span>
    </div>
  </div>
</template>

<style module>
.sk {
  display: inline-block;
  height: 10px;
  border-radius: var(--radius-full);
  position: relative;
  overflow: hidden;
  background: var(--color-surface-raised);
}
.glow {
  position: absolute;
  inset: 0;
  background: linear-gradient(90deg, transparent 0%, var(--color-border-strong) 50%, transparent 100%);
  transform: translateX(-100%);
}
.sk-dot {
  width: 8px;
  height: 8px;
}
.sk-sm {
  width: 56px;
}
.spacer {
  flex: 1;
}
</style>

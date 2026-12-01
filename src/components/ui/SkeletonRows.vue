<script setup lang="ts">
import { useTemplateRef } from 'vue'
import { shimmer, useAnimation } from '@/animations'

const props = withDefaults(defineProps<{ rows?: number }>(), { rows: 6 })

const root = useTemplateRef<HTMLElement>('root')

useAnimation(root, (el, reduced) => {
  if (!reduced) shimmer(el.querySelectorAll('[data-shimmer]'))
}, () => props.rows)
</script>

<template>
  <div ref="root" class="card list" aria-busy="true" aria-label="Cargando">
    <div v-for="i in rows" :key="i" class="row">
      <span data-shimmer :class="[$style.sk, $style['sk-dot']]" />
      <span data-shimmer :class="$style.sk" :style="{ width: `${140 + ((i * 53) % 120)}px` }" />
      <span data-shimmer :class="[$style.sk, $style['sk-sm']]" />
      <span :class="$style.spacer" />
      <span data-shimmer :class="[$style.sk, $style['sk-sm']]" />
    </div>
  </div>
</template>

<style module>
.sk {
  display: inline-block;
  height: 10px;
  border-radius: var(--radius-full);
  background: linear-gradient(90deg, var(--color-surface-subtle) 0%, var(--color-surface-muted) 50%, var(--color-surface-subtle) 100%);
  background-size: 200% 100%;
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

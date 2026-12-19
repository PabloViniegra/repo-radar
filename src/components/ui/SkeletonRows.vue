<script setup lang="ts">
import { useCssModule, useTemplateRef } from 'vue'
import { pulse, useAnimation } from '@/animations'

const props = withDefaults(defineProps<{ rows?: number }>(), { rows: 6 })

const root = useTemplateRef<HTMLElement>('root')
const styles = useCssModule()

useAnimation(root, (el, reduced) => {
  if (reduced) return

  const bars = el.querySelectorAll(`.${styles.sk}`)

  if (bars.length) pulse(bars)
}, () => props.rows)
</script>

<template>
  <div ref="root" class="panel list" aria-busy="true" aria-label="Cargando">
    <div v-for="i in rows" :key="i" class="row">
      <span :class="[$style.sk, $style['sk-dot']]" />
      <span :class="$style.sk" :style="{ width: `${140 + ((i * 53) % 120)}px` }" />
      <span :class="[$style.sk, $style['sk-sm']]" />
      <span :class="$style.spacer" />
      <span :class="[$style.sk, $style['sk-sm']]" />
    </div>
  </div>
</template>

<style module>
.sk {
  display: inline-block;
  height: 10px;
  border-radius: var(--radius-full);
  background: var(--color-surface-raised);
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

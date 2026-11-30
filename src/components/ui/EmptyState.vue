<script setup lang="ts">
import OctIcon from './OctIcon.vue'

withDefaults(defineProps<{ icon?: string; title: string; hint?: string; positive?: boolean }>(), {
  icon: 'inbox',
  positive: false,
})
</script>

<template>
  <div class="card" :class="$style.empty">
    <OctIcon :name="icon" :size="24" :class="positive ? $style.positive : 'subtle'" />
    <p class="t-title">{{ title }}</p>
    <p v-if="hint" class="t-body-sm muted">{{ hint }}</p>
    <slot />
  </div>
</template>

<style module>
.empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-2);
  padding: var(--space-10) var(--space-6);
  text-align: center;
}
.positive {
  color: var(--color-state-open);
}
</style>

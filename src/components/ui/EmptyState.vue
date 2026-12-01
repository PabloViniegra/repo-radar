<script setup lang="ts">
import type { IconName } from '@/domain/icons'
import AppIcon from './AppIcon.vue'

withDefaults(defineProps<{ icon?: IconName; title: string; hint?: string; positive?: boolean }>(), {
  icon: 'inbox',
  positive: false,
})
</script>

<template>
  <div class="panel" :class="$style.empty">
    <AppIcon :name="icon" :size="24" :class="positive ? $style.positive : 'subtle'" />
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
  color: var(--color-state-ok);
}
</style>

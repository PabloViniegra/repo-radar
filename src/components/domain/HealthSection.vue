<script setup lang="ts">
import AppIcon from '@/components/ui/AppIcon.vue'
import type { IconName } from '@/domain/icons'

defineProps<{ label: string; icon: IconName; count: number; tone?: 'alert' | 'caution' }>()
</script>

<template>
  <section v-if="count" class="section">
    <h2 class="t-headline-md" :class="$style.heading">
      <span :class="$style.marker" :data-tone="tone"><AppIcon :name="icon" :size="18" /></span>
      {{ label }}
      <span class="t-mono muted" :class="$style.count">{{ count }}</span>
    </h2>
    <div class="panel list" :data-defer-rows="count > 50 || undefined">
      <slot />
    </div>
  </section>
</template>

<style module>
.heading {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  margin-bottom: var(--space-2);
}
.marker {
  display: grid;
  place-items: center;
  width: var(--space-8);
  height: var(--space-8);
  border-radius: var(--radius-full);
  color: var(--color-state-idle);
  background: var(--color-state-idle-container);
}
.marker[data-tone='alert'] {
  color: var(--color-state-alert);
  background: var(--color-state-alert-container);
}
.marker[data-tone='caution'] {
  color: var(--color-state-caution);
  background: var(--color-state-caution-container);
}
.count {
  padding: 2px var(--space-2);
  border-radius: var(--radius-sm);
  background: var(--color-surface-raised);
}
</style>

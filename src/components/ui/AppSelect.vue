<script setup lang="ts" generic="T extends string | number">
import OctIcon from './OctIcon.vue'

defineProps<{ options: { value: T; label: string }[]; label?: string }>()

const model = defineModel<T>({ required: true })
</script>

<template>
  <span :class="$style.wrap">
    <select v-model="model" :class="$style.select" :aria-label="label">
      <option v-for="o in options" :key="o.value" :value="o.value">{{ o.label }}</option>
    </select>
    <OctIcon name="chevron-down" :size="14" :class="$style.chevron" />
  </span>
</template>

<style module>
.wrap {
  position: relative;
  display: inline-flex;
  align-items: center;
}
.select {
  appearance: none;
  height: 32px;
  padding: 0 calc(var(--space-2) + 18px) 0 var(--space-3);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-surface-subtle);
  font-size: var(--type-body-sm-size);
  transition: border-color var(--motion-fast) var(--motion-ease-out);
}
.select:hover {
  border-color: var(--color-border-strong);
}
.select:focus-visible {
  border-color: var(--color-border-strong);
  border-radius: var(--radius-md);
}
.select option {
  background: var(--color-surface);
  color: var(--color-text);
}
.chevron {
  position: absolute;
  right: var(--space-2);
  color: var(--color-text-subtle);
  pointer-events: none;
}
</style>

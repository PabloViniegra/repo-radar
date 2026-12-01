<script setup lang="ts" generic="T extends string">
defineProps<{ options: { id: T; label: string }[]; label: string }>()

const model = defineModel<T>({ required: true })
</script>

<template>
  <div :class="$style.segmented" role="radiogroup" :aria-label="label">
    <button
      v-for="o in options"
      :key="o.id"
      type="button"
      role="radio"
      :aria-checked="model === o.id"
      :class="[$style.option, { [$style.on]: model === o.id }]"
      @click="model = o.id"
    >
      {{ o.label }}
    </button>
  </div>
</template>

<style module>
.segmented {
  display: inline-flex;
  gap: 2px;
  padding: 2px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-surface-subtle);
}
.option {
  height: 26px;
  padding: 0 var(--space-3);
  border: 0;
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--color-text-muted);
  font-size: var(--type-body-sm-size);
  font-weight: var(--type-body-medium-weight);
  transition:
    background-color var(--motion-fast) var(--motion-ease-out),
    color var(--motion-fast) var(--motion-ease-out);
}
.option:hover {
  background: var(--color-surface-muted);
  color: var(--color-text);
}
.option:focus-visible {
  outline-offset: 0;
}
.option.on {
  background: var(--color-surface);
  color: var(--color-text);
  box-shadow: 0 0 0 1px var(--color-border-strong);
}
</style>

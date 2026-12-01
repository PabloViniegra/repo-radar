<script setup lang="ts" generic="T extends string">
const props = defineProps<{ options: { id: T; label: string }[]; label: string; keyshortcuts?: string }>()

const model = defineModel<T>({ required: true })

const STEP = new Map([
  ['ArrowRight', 1],
  ['ArrowDown', 1],
  ['ArrowLeft', -1],
  ['ArrowUp', -1],
])

function onKeydown(e: KeyboardEvent, index: number) {
  const n = props.options.length
  const step = STEP.get(e.key)
  const next = e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : step ? (index + step + n) % n : -1

  if (next === -1) return
  e.preventDefault()
  model.value = props.options[next].id
  const group = e.currentTarget instanceof HTMLElement ? e.currentTarget.parentElement : null
  group?.querySelectorAll<HTMLButtonElement>('[role="radio"]')[next]?.focus()
}
</script>

<template>
  <div :class="$style.segmented" role="radiogroup" :aria-label="label" :aria-keyshortcuts="keyshortcuts">
    <button
      v-for="(o, i) in options"
      :key="o.id"
      type="button"
      role="radio"
      :aria-checked="model === o.id"
      :tabindex="model === o.id ? 0 : -1"
      :class="[$style.option, { [$style.on]: model === o.id }]"
      @click="model = o.id"
      @keydown="onKeydown($event, i)"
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
  white-space: nowrap;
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

<script setup lang="ts">
import OctIcon from '@/components/ui/OctIcon.vue'
import KbdKey from '@/components/ui/KbdKey.vue'

defineProps<{ shortcutEnabled: boolean }>()

const filter = defineModel<string>({ required: true })

function onEscape(e: KeyboardEvent) {
  if (filter.value) filter.value = ''
  else if (e.target instanceof HTMLElement) e.target.blur()
}
</script>

<template>
  <label :class="$style.filter">
    <OctIcon name="filter" :size="14" class="subtle" />
    <input
      v-model="filter"
      name="repository-filter"
      autocomplete="off"
      data-filter
      placeholder="Filtrar…"
      spellcheck="false"
      aria-label="Filtrar repositorios"
      :aria-keyshortcuts="shortcutEnabled ? '/' : undefined"
      @keydown.esc.stop="onEscape"
    />
    <KbdKey v-if="shortcutEnabled && !filter" aria-hidden="true">/</KbdKey>
  </label>
</template>

<style module>
.filter {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  height: 32px;
  padding: 0 var(--space-2);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-surface-subtle);
  transition: border-color var(--motion-fast) var(--motion-ease-out);
}
.filter:hover,
.filter:focus-within {
  border-color: var(--color-border-strong);
}
.filter:has(input:focus-visible) {
  outline: 2px solid var(--color-focus);
  outline-offset: 2px;
}
.filter input {
  width: 18ch;
  border: 0;
  outline: 0;
  background: transparent;
  font-size: var(--type-body-sm-size);
  user-select: text;
}
</style>

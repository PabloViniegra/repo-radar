<script setup lang="ts" generic="T extends string">
import CounterPill from './CounterPill.vue'
import type { UiState } from '@/domain/state'

const props = defineProps<{ tabs: { id: T; label: string; count?: number; state?: UiState }[]; panelId: string }>()

const model = defineModel<T>({ required: true })

function move(step: number) {
  const current = props.tabs.findIndex((t) => t.id === model.value)
  const next = (current + step + props.tabs.length) % props.tabs.length

  model.value = props.tabs[next].id
  document.getElementById(`${props.panelId}-tab-${props.tabs[next].id}`)?.focus()
}
</script>

<template>
  <div :class="$style.tabs" role="tablist" @keydown.right.prevent="move(1)" @keydown.left.prevent="move(-1)">
    <button
      v-for="tab in tabs"
      :id="`${panelId}-tab-${tab.id}`"
      :key="tab.id"
      role="tab"
      :class="[$style.tab, { [$style['tab--active']]: model === tab.id }]"
      :aria-selected="model === tab.id"
      :aria-controls="panelId"
      :tabindex="model === tab.id ? 0 : -1"
      @click="model = tab.id"
    >
      {{ tab.label }}
      <CounterPill v-if="tab.count !== undefined" :value="tab.count" :state="tab.state" />
    </button>
  </div>
</template>

<style module>
.tabs {
  display: flex;
  gap: var(--space-4);
  border-bottom: 1px solid var(--color-border);
  margin-bottom: var(--space-4);
}
.tab {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  height: 40px;
  padding: 0 var(--space-1);
  border: 0;
  background: none;
  color: var(--color-text-muted);
  font-weight: var(--type-body-medium-weight);
  transition: color var(--motion-fast) var(--motion-ease-out);
}
.tab:hover {
  color: var(--color-text);
}
.tab--active {
  color: var(--color-text);
}
.tab--active::after {
  content: '';
  position: absolute;
  left: 0;
  right: 0;
  bottom: -1px;
  height: 2px;
  background: var(--color-text);
}
</style>

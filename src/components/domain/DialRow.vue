<script setup lang="ts">
import { RouterLink } from 'vue-router'
import DialRing from '@/components/ui/DialRing.vue'
import type { Dial } from '@/domain/dials'

defineProps<{ dials: Dial[]; loading?: boolean }>()

defineEmits<{ showFailing: [] }>()
</script>

<template>
  <div v-if="loading" :class="$style.dials" aria-hidden="true">
    <span v-for="d in dials" :key="d.id" :class="[$style.dial, $style.placeholder]" />
  </div>
  <nav v-else :class="$style.dials" aria-label="Totales">
    <component
      :is="d.to ? RouterLink : 'button'"
      v-for="d in dials"
      :key="d.id"
      v-bind="d.to ? { to: d.to } : { type: 'button', onClick: () => $emit('showFailing') }"
      :aria-label="d.label"
      :class="[$style.dial, { [$style.lead]: d.lead }]"
    >
      <DialRing :value="d.value" :fill="d.fill" :state="d.value ? d.state : undefined" />
      <span :class="$style.text">
        <span class="t-title truncate">{{ d.title }}</span>
        <span class="t-body-sm muted" :class="$style.caption">{{ d.caption }}</span>
      </span>
    </component>
  </nav>
</template>

<style module>
.dials {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: var(--space-3);
}
.dial {
  display: flex;
  align-items: center;
  gap: var(--space-4);
  min-width: 0;
  padding: 18px;
  border: 0;
  border-radius: var(--radius-xl);
  background: var(--color-surface);
  color: var(--color-text);
  text-align: left;
  text-decoration: none;
  transition: background-color var(--motion-fast) var(--motion-ease-out);
}
.dial:hover,
.lead {
  background: var(--color-surface-raised);
  box-shadow: var(--shadow-raised);
}
.placeholder {
  block-size: calc(var(--size-dial) + 36px);
}
.text {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}
.caption {
  overflow-wrap: anywhere;
}
@container content (max-width: 900px) {
  .dial {
    gap: var(--space-2);
    padding: var(--space-2) var(--space-3);
  }
  .placeholder {
    block-size: var(--size-workflow-row);
  }
}
@container content (max-width: 720px) {
  .dials {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>

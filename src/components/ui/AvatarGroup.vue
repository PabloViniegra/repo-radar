<script setup lang="ts">
import { computed } from 'vue'
import { vTooltip } from '@/directives/tooltip'
import type { Actor } from '@/domain/types'
import UserAvatar from './UserAvatar.vue'

const props = withDefaults(defineProps<{ people: Actor[]; max?: number }>(), { max: 3 })

const shown = computed(() => (props.people.length > props.max ? props.people.slice(0, props.max - 1) : props.people))
const rest = computed(() => props.people.slice(shown.value.length))
</script>

<template>
  <div :class="$style.group">
    <UserAvatar v-for="person in shown" :key="person.login" :src="person.avatarUrl" :login="person.login" />
    <span
      v-if="rest.length"
      role="img"
      :aria-label="`${rest.length} más: ${rest.map((p) => p.login).join(', ')}`"
      v-tooltip="rest.map((p) => p.login).join('\n')"
      class="t-mono"
      :class="$style.more"
    >+{{ rest.length }}</span>
  </div>
</template>

<style module>
.group {
  display: flex;
  min-width: 20px;
}
.group > * + * {
  margin-left: -6px;
}
.more {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 20px;
  height: 20px;
  padding: 0 var(--space-1);
  border-radius: var(--radius-full);
  background: var(--color-surface-raised);
  box-shadow: 0 0 0 1px var(--color-border);
  color: var(--color-text-muted);
  font-size: var(--type-mono-sm-size);
}
</style>

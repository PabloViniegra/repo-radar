<script setup lang="ts">
import { computed } from 'vue'
import OctIcon from './OctIcon.vue'
import AppButton from './AppButton.vue'
import type { SyncError } from '@/domain/types'
import { clockTime } from '@/domain/time'

const props = defineProps<{ error: SyncError }>()

defineEmits<{ retry: [] }>()

const message = computed(() =>
  props.error.kind === 'rate-limit' && props.error.resetAt
    ? `${props.error.message} — resets at ${clockTime(props.error.resetAt)}`
    : props.error.message,
)
</script>

<template>
  <div :class="$style.banner" role="alert">
    <OctIcon name="alert" />
    <span class="truncate">{{ message }}</span>
    <AppButton size="sm" variant="ghost" @click="$emit('retry')">Retry</AppButton>
  </div>
</template>

<style module>
.banner {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  padding: var(--space-2) var(--space-3);
  margin-bottom: var(--space-4);
  border: 1px solid color-mix(in srgb, var(--color-state-closed) 40%, transparent);
  border-radius: var(--radius-md);
  background: var(--color-state-closed-container);
  color: var(--color-state-closed);
  font-size: var(--type-body-sm-size);
}
.banner > span {
  flex: 1;
}
</style>

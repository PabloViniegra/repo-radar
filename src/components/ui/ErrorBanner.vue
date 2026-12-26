<script setup lang="ts">
import { computed } from 'vue'
import AppIcon from './AppIcon.vue'
import AppButton from './AppButton.vue'
import type { SyncError } from '@/domain/types'
import { clockTime } from '@/domain/time'

const props = withDefaults(defineProps<{ error: SyncError; actionLabel?: string }>(), { actionLabel: 'Reintentar' })

defineEmits<{ retry: [] }>()

const message = computed(() =>
  props.error.kind === 'rate-limit' && props.error.resetAt
    ? `${props.error.message}, se reinicia a las ${clockTime(props.error.resetAt)}`
    : props.error.message,
)
</script>

<template>
  <div :class="$style.banner" role="status">
    <AppIcon name="alert" />
    <span>{{ message }}</span>
    <AppButton v-if="error.kind !== 'rate-limit'" size="sm" variant="secondary" @click="$emit('retry')">{{ actionLabel }}</AppButton>
  </div>
</template>

<style module>
.banner {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  justify-items: start;
  gap: var(--space-2);
  padding: var(--space-2) var(--space-3);
  margin-bottom: var(--space-4);
  border-radius: var(--radius-lg);
  background: var(--color-state-alert-container);
  color: var(--color-state-alert);
  font-size: var(--type-body-sm-size);
}
</style>

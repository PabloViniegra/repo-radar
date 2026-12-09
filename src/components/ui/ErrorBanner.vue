<script setup lang="ts">
import { computed } from 'vue'
import AppIcon from './AppIcon.vue'
import AppButton from './AppButton.vue'
import type { SyncError } from '@/domain/types'
import { clockTime } from '@/domain/time'

const props = defineProps<{ error: SyncError }>()

defineEmits<{ retry: [] }>()

const message = computed(() =>
  props.error.kind === 'rate-limit' && props.error.resetAt
    ? `${props.error.message}, se reinicia a las ${clockTime(props.error.resetAt)}`
    : props.error.message,
)
</script>

<template>
  <div :class="$style.banner" role="alert">
    <AppIcon name="alert" />
    <span>{{ message }}</span>
    <AppButton v-if="error.kind !== 'rate-limit'" size="sm" variant="secondary" @click="$emit('retry')">Reintentar</AppButton>
  </div>
</template>

<style module>
.banner {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
  padding: var(--space-2) var(--space-3);
  margin-bottom: var(--space-4);
  border-radius: var(--radius-lg);
  background: var(--color-state-alert-container);
  color: var(--color-state-alert);
  font-size: var(--type-body-sm-size);
}
.banner > span {
  flex: 1 1 32ch;
  min-width: 0;
}
</style>

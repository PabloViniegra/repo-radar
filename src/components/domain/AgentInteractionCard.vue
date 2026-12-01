<script setup lang="ts">
import type { Interaction } from 'eve/vue'
import AppButton from '@/components/ui/AppButton.vue'
import OctIcon from '@/components/ui/OctIcon.vue'
import { openExternal } from '@/platform/tauri'

defineProps<{
  interaction: Interaction
  disabled?: boolean
}>()

const emit = defineEmits<{
  answer: [payload: { interactionId: string; optionId: string }]
}>()

function buttonVariant(style: 'primary' | 'danger' | 'default' | undefined): 'primary' | 'danger' | 'secondary' {
  if (style === 'primary') return 'primary'

  if (style === 'danger') return 'danger'

  return 'secondary'
}
</script>

<template>
  <div :class="$style.card">
    <div :class="$style.header">
      <OctIcon name="key" :size="14" :class="$style.icon" />
      <span class="t-caption" :class="$style.title">{{ interaction.request.title ?? 'Confirmación requerida' }}</span>
      <span v-if="interaction.status === 'settled'" class="t-caption subtle">{{ interaction.outcome }}</span>
    </div>

    <p class="t-body-sm" :class="$style.prompt">{{ interaction.request.prompt }}</p>

    <div v-if="interaction.request.signIn?.url" :class="$style.actions">
      <AppButton size="sm" variant="secondary" icon="link-external" @click="openExternal(interaction.request.signIn.url)">
        {{ interaction.request.signIn.displayName ?? interaction.request.signIn.name }}
      </AppButton>
      <span v-if="interaction.request.signIn.userCode" class="t-mono selectable" :class="$style.code">
        {{ interaction.request.signIn.userCode }}
      </span>
    </div>

    <div v-if="interaction.request.link?.url" :class="$style.actions">
      <AppButton size="sm" variant="ghost" icon="link-external" @click="openExternal(interaction.request.link.url)">
        {{ interaction.request.link.label ?? 'Abrir enlace' }}
      </AppButton>
    </div>

    <div v-if="interaction.status === 'open' && interaction.request.options?.length" :class="$style.actions">
      <AppButton
        v-for="opt in interaction.request.options"
        :key="opt.id"
        size="sm"
        :variant="buttonVariant(opt.style)"
        :disabled="disabled"
        :title="opt.description"
        @click="emit('answer', { interactionId: interaction.interactionId, optionId: opt.id })"
      >
        {{ opt.label }}
      </AppButton>
    </div>
  </div>
</template>

<style module>
.card {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  padding: var(--space-3);
  border: 1px solid var(--color-border-strong);
  border-radius: var(--radius-md);
  background: var(--color-surface-subtle);
}
.header {
  display: flex;
  align-items: center;
  gap: var(--space-2);
}
.icon {
  color: var(--color-state-pending);
}
.title {
  flex: 1;
  color: var(--color-text);
}
.prompt {
  color: var(--color-text-muted);
  white-space: pre-wrap;
}
.actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
}
.code {
  padding: 2px 6px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
}
</style>

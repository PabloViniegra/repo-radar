<script setup lang="ts">
import { computed, useId } from 'vue'
import type { Interaction } from 'eve/vue'
import AppButton from '@/components/ui/AppButton.vue'
import OctIcon from '@/components/ui/OctIcon.vue'
import { describeInteraction, describeInteractionOutcome, interactionPhase, type InteractionAnswer } from '@/domain/eve'
import { openExternal } from '@/platform/tauri'

const props = defineProps<{
  interaction: Interaction
  disabled?: boolean
  pendingAnswer?: InteractionAnswer | null
  activePromptId?: string | null
}>()

const emit = defineEmits<{
  answer: [payload: InteractionAnswer]
}>()

const titleId = useId()

const phase = computed(() =>
  interactionPhase({
    interactionId: props.interaction.interactionId,
    status: props.interaction.status,
    answered: props.interaction.answer !== undefined,
    pendingId: props.pendingAnswer?.interactionId ?? null,
    activePromptId: props.activePromptId ?? null,
  }),
)

const isActionable = computed(() => phase.value === 'active' || phase.value === 'sending')
const meta = computed(() => describeInteraction(props.interaction.request.kind))
const outcome = computed(() => describeInteractionOutcome(props.interaction.request.kind, props.interaction.outcome))

const pickedId = computed(() => {
  if (props.interaction.answer?.optionId) return props.interaction.answer.optionId

  return props.pendingAnswer?.interactionId === props.interaction.interactionId ? props.pendingAnswer.optionId : null
})

const answerLabel = computed(() => {
  const answer = props.interaction.answer

  if (!answer) return ''

  const option = props.interaction.request.options?.find((opt) => opt.id === answer.optionId)

  return option?.label ?? answer.text ?? ''
})

function buttonVariant(style: 'primary' | 'danger' | 'default' | undefined): 'primary' | 'danger' | 'secondary' {
  if (style === 'primary') return 'primary'

  if (style === 'danger') return 'danger'

  return 'secondary'
}
</script>

<template>
  <section
    :class="[$style.card, isActionable ? $style['card--open'] : $style['card--quiet']]"
    :aria-labelledby="titleId"
  >
    <header :class="$style.header">
      <OctIcon :name="meta.icon" :size="14" :class="isActionable ? $style['icon-open'] : 'subtle'" />
      <span :id="titleId" class="t-caption truncate" :class="$style.title">{{ interaction.request.title ?? meta.title }}</span>
      <span v-if="isActionable" class="t-caption" :class="[$style.pill, $style['pill-pending']]">Pendiente</span>
      <span v-else-if="phase === 'queued'" class="t-caption" :class="[$style.pill, $style['pill-draft']]">En cola</span>
      <span v-else class="t-caption" :class="[$style.pill, $style[`pill-${outcome.tone}`]]">
        <OctIcon :name="outcome.icon" :size="12" />
        {{ outcome.label }}
      </span>
    </header>

    <p class="t-body-sm" :class="[$style.prompt, { [$style['prompt--settled']]: phase === 'settled' }]">{{ interaction.request.prompt }}</p>

    <template v-if="isActionable">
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

      <div v-if="interaction.request.options?.length" :class="$style.actions">
        <AppButton
          v-for="opt in interaction.request.options"
          :key="opt.id"
          size="sm"
          :variant="buttonVariant(opt.style)"
          :disabled="disabled || Boolean(interaction.answer)"
          :title="opt.description"
          :class="{ [$style.dimmed]: phase === 'sending' && pickedId !== opt.id }"
          @click="emit('answer', { interactionId: interaction.interactionId, optionId: opt.id })"
        >
          {{ opt.label }}
        </AppButton>
        <span class="t-caption subtle" role="status">{{ phase === 'sending' ? 'Enviando respuesta…' : '' }}</span>
      </div>
    </template>

    <p v-else-if="phase === 'queued'" class="t-caption subtle">Podrás responder cuando resuelvas la petición anterior.</p>

    <p v-else-if="answerLabel" class="t-caption subtle">
      Elegiste: <span :class="$style.answer">{{ answerLabel }}</span>
    </p>
  </section>
</template>

<style module>
.card {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  padding: var(--space-3);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
}
.card--open {
  border-color: color-mix(in srgb, var(--color-state-pending) 55%, var(--color-border));
  background: color-mix(in srgb, var(--color-state-pending-container) 60%, var(--color-surface-subtle));
  box-shadow: inset 3px 0 0 var(--color-state-pending);
}
.card--quiet {
  gap: var(--space-1);
  padding: var(--space-2) var(--space-3);
  background: var(--color-surface-subtle);
}
.header {
  display: flex;
  align-items: center;
  gap: var(--space-2);
}
.icon-open {
  color: var(--color-state-pending);
}
.title {
  flex: 1;
  color: var(--color-text);
}
.pill {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 1px 6px;
  border-radius: var(--radius-full);
  white-space: nowrap;
}
.pill-pending {
  background: var(--color-state-pending-container);
  color: var(--color-state-pending);
}
.pill-open {
  background: var(--color-state-open-container);
  color: var(--color-state-open);
}
.pill-closed {
  background: var(--color-state-closed-container);
  color: var(--color-state-closed);
}
.pill-draft {
  background: var(--color-state-draft-container);
  color: var(--color-state-draft);
}
.prompt {
  color: var(--color-text);
  white-space: pre-wrap;
}
.prompt--settled {
  color: var(--color-text-muted);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
}
.dimmed {
  opacity: 0.5;
}
.answer {
  color: var(--color-text);
}
.code {
  padding: 2px 6px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
}
</style>

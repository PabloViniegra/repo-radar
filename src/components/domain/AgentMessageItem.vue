<script setup lang="ts">
import type { EveMessage, EveMessagePart } from 'eve/vue'
import type { InteractionAnswer } from '@/domain/eve'
import AgentInteractionCard from './AgentInteractionCard.vue'
import AgentReasoningBlock from './AgentReasoningBlock.vue'
import AgentToolCall from './AgentToolCall.vue'

defineProps<{
  message: EveMessage
  disabled?: boolean
  pendingAnswer?: InteractionAnswer | null
  activePromptId?: string | null
}>()

const emit = defineEmits<{
  answer: [payload: InteractionAnswer]
}>()

function partKey(part: EveMessagePart, idx: number): string {
  if (part.type === 'tool') return `tool:${part.callId}`

  if (part.type === 'interaction') return `interaction:${part.interactionId}`

  if ((part.type === 'text' || part.type === 'reasoning') && part.id) return `${part.type}:${part.id}`

  return `${part.type}:${idx}`
}
</script>

<template>
  <article :class="[$style.item, message.role === 'user' ? $style['item--user'] : $style['item--assistant']]">
    <header :class="$style.meta">
      <span class="t-label-caps subtle">{{ message.role === 'user' ? 'Tú' : 'Eve' }}</span>
      <span v-if="message.metadata?.status === 'submitted'" class="t-caption subtle">enviando…</span>
      <span v-else-if="message.metadata?.status === 'streaming'" class="t-caption" :class="$style.live">en directo</span>
      <span v-else-if="message.metadata?.status === 'failed'" class="t-caption" :class="$style.err">error</span>
    </header>

    <div :class="$style.parts">
      <template v-for="(part, idx) in message.parts" :key="partKey(part, idx)">
        <p v-if="part.type === 'text' && part.text" class="t-body-sm selectable" :class="$style.text">{{ part.text }}</p>

        <AgentReasoningBlock
          v-else-if="part.type === 'reasoning' && part.text"
          :text="part.text"
          :streaming="part.state === 'streaming'"
        />

        <AgentToolCall
          v-else-if="part.type === 'tool' && !part.hidden"
          :part="part"
          :disabled="disabled"
          :pending-answer="pendingAnswer"
          :active-prompt-id="activePromptId"
          @answer="emit('answer', $event)"
        />

        <AgentInteractionCard
          v-else-if="part.type === 'interaction'"
          :interaction="part"
          :disabled="disabled"
          :pending-answer="pendingAnswer"
          :active-prompt-id="activePromptId"
          @answer="emit('answer', $event)"
        />
      </template>
    </div>
  </article>
</template>

<style module>
.item {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
  padding: var(--space-3);
  border-radius: var(--radius-lg);
  border: 1px solid var(--color-border);
}
.item--user {
  background: var(--color-surface-subtle);
  margin-left: var(--space-5);
}
.item--assistant {
  background: var(--color-surface);
}
.meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
}
.parts {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}
.text {
  white-space: pre-wrap;
  word-break: break-word;
}
.live {
  color: var(--color-state-info);
}
.err {
  color: var(--color-state-closed);
}
</style>

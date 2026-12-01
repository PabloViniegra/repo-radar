<script setup lang="ts">
import { computed, useTemplateRef } from 'vue'
import type { EveToolPart } from 'eve/vue'
import { spin, useAnimation } from '@/animations'
import OctIcon from '@/components/ui/OctIcon.vue'
import type { InteractionAnswer } from '@/domain/eve'
import AgentInteractionCard from './AgentInteractionCard.vue'
import { describeToolState } from '@/domain/eve'

const props = defineProps<{
  part: EveToolPart
  disabled?: boolean
  pendingAnswer?: InteractionAnswer | null
  activePromptId?: string | null
}>()

const emit = defineEmits<{
  answer: [payload: InteractionAnswer]
}>()

const iconWrap = useTemplateRef<HTMLElement>('iconWrap')
const meta = computed(() => describeToolState(props.part.state))
const spinning = computed(() => meta.value.active && meta.value.icon === 'sync')

useAnimation(
  iconWrap,
  (el, reduced) => {
    if (spinning.value && !reduced && el.firstElementChild) spin(el.firstElementChild)
  },
  () => spinning.value,
)

const inputPreview = computed(() => {
  if (props.part.state === 'streaming') return props.part.inputText

  if (props.part.input === undefined) return ''

  try {
    return JSON.stringify(props.part.input, null, 2) ?? ''
  } catch {
    return String(props.part.input)
  }
})

const outputPreview = computed(() => {
  if (props.part.state === 'streaming' || props.part.output === undefined) return ''

  try {
    return JSON.stringify(props.part.output, null, 2) ?? ''
  } catch {
    return String(props.part.output)
  }
})

const errorMessage = computed(() => (props.part.state === 'streaming' ? '' : props.part.error?.message ?? ''))
const hasDetails = computed(() => Boolean(inputPreview.value || outputPreview.value || errorMessage.value))
</script>

<template>
  <div :class="[$style.tool, $style[`tone-${meta.tone}`]]">
    <details :class="$style.details" :open="meta.active || meta.tone === 'closed'">
      <summary :class="$style.summary">
        <span ref="iconWrap" :class="[$style.icon, $style[`icon-${meta.tone}`]]">
          <OctIcon :name="meta.icon" :size="14" />
        </span>
        <span class="t-mono truncate" :class="$style.name">{{ part.label || part.name }}</span>
        <span class="t-caption" :class="[$style.pill, $style[`pill-${meta.tone}`]]">{{ meta.label }}</span>
      </summary>

      <div v-if="hasDetails" :class="$style.body">
        <div v-if="inputPreview" :class="$style.section">
          <span class="t-label-caps subtle">Parámetros</span>
          <pre class="t-mono selectable" :class="$style.pre">{{ inputPreview }}</pre>
        </div>

        <div v-if="outputPreview" :class="$style.section">
          <span class="t-label-caps subtle">Resultado</span>
          <pre class="t-mono selectable" :class="$style.pre">{{ outputPreview }}</pre>
        </div>

        <p v-if="errorMessage" class="t-caption" :class="$style.err">{{ errorMessage }}</p>
      </div>
    </details>

    <AgentInteractionCard
      v-if="part.interaction"
      :interaction="part.interaction"
      :disabled="disabled"
      :pending-answer="pendingAnswer"
      :active-prompt-id="activePromptId"
      @answer="emit('answer', $event)"
    />
  </div>
</template>

<style module>
.tool {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}
.details {
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-surface-subtle);
  overflow: hidden;
}
.tone-pending .details {
  border-color: color-mix(in srgb, var(--color-state-pending) 45%, var(--color-border));
}
.tone-closed .details {
  border-color: color-mix(in srgb, var(--color-state-closed) 45%, var(--color-border));
}
.summary {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  padding: 6px var(--space-2);
  cursor: pointer;
  list-style: none;
}
.icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
}
.icon-pending {
  color: var(--color-state-pending);
}
.icon-open {
  color: var(--color-state-open);
}
.icon-closed {
  color: var(--color-state-closed);
}
.icon-draft {
  color: var(--color-state-draft);
}
.name {
  flex: 1;
  font-size: var(--type-caption-size);
  color: var(--color-text);
}
.pill {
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
.body {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  padding: var(--space-2);
  border-top: 1px solid var(--color-border);
  background: var(--color-surface);
}
.section {
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.pre {
  margin: 0;
  max-height: 160px;
  overflow: auto;
  padding: var(--space-2);
  border-radius: var(--radius-sm);
  background: var(--color-background);
  font-size: var(--type-mono-sm-size);
  line-height: var(--type-mono-sm-line);
  white-space: pre-wrap;
  word-break: break-word;
  color: var(--color-text-muted);
}
.err {
  color: var(--color-state-closed);
}
</style>

<script setup lang="ts">
import { nextTick, onMounted, useTemplateRef, watch } from 'vue'
import AppButton from '@/components/ui/AppButton.vue'
import OctIcon from '@/components/ui/OctIcon.vue'

const props = defineProps<{
  contextLabel: string | null
  disabled: boolean
  focusTrigger: number
}>()

const emit = defineEmits<{
  submit: []
  cancel: []
  clearContext: []
}>()

const draft = defineModel<string>({ required: true })
const inputEl = useTemplateRef<HTMLTextAreaElement>('inputEl')

function onKeydown(e: KeyboardEvent): void {
  if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
    e.preventDefault()
    emit('submit')
  }
}

watch(
  () => props.focusTrigger,
  () => nextTick(() => inputEl.value?.focus()),
)

onMounted(() => {
  nextTick(() => inputEl.value?.focus())
})
</script>

<template>
  <form :class="$style.composer" @submit.prevent="emit('submit')">
    <div v-if="contextLabel" :class="$style.context">
      <OctIcon name="repo" :size="12" class="subtle" />
      <span class="t-caption truncate" :class="$style['context-label']">{{ contextLabel }}</span>
      <button type="button" :class="$style['context-clear']" aria-label="Quitar contexto" @click="emit('clearContext')">
        <OctIcon name="x" :size="12" />
      </button>
    </div>

    <label for="eve-question" class="t-caption muted">Pregunta a Eve</label>
    <div :class="$style['input-row']">
      <textarea
        id="eve-question"
        ref="inputEl"
        v-model="draft"
        name="question"
        autocomplete="off"
        :class="$style.textarea"
        rows="2"
        placeholder="Enter para enviar"
        :disabled="disabled"
        @keydown="onKeydown"
      />
      <AppButton
        v-if="disabled"
        type="button"
        variant="danger"
        size="sm"
        icon="square-fill"
        label="Detener generación"
        icon-only
        @click="emit('cancel')"
      />
      <AppButton v-else type="submit" variant="primary" size="sm" icon="paper-airplane" label="Enviar" icon-only :disabled="!draft.trim()" />
    </div>
  </form>
</template>

<style module>
.composer {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  padding: var(--space-3);
  border-top: 1px solid var(--color-border);
  background: var(--color-surface);
}
.context {
  display: flex;
  align-items: center;
  gap: var(--space-1);
  padding: 2px var(--space-2);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-surface-subtle);
}
.context-label {
  flex: 1;
  color: var(--color-text-muted);
}
.context-clear {
  display: inline-flex;
  padding: 2px;
  border: 0;
  background: transparent;
  color: var(--color-text-subtle);
}
.context-clear:hover {
  color: var(--color-text);
}
.input-row {
  display: flex;
  align-items: flex-end;
  gap: var(--space-2);
}
.textarea {
  flex: 1;
  min-width: 0;
  min-height: 44px;
  max-height: 140px;
  padding: var(--space-2);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-background);
  color: var(--color-text);
  font-family: inherit;
  font-size: var(--type-body-sm-size);
  line-height: var(--type-body-sm-line);
  resize: vertical;
}
.textarea:focus {
  border-color: var(--color-focus);
}
</style>

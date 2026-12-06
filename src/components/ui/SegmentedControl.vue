<script setup lang="ts" generic="T extends string">
import { onBeforeUnmount, onMounted, useTemplateRef, watch } from 'vue'
import { killAnimations, slideThumb } from '@/animations'
import type { SegmentedOption } from '@/domain/types'

const props = defineProps<{ options: SegmentedOption<T>[]; label: string; keyshortcuts?: string }>()

const model = defineModel<T>({ required: true })

const group = useTemplateRef<HTMLElement>('group')
const thumb = useTemplateRef<HTMLElement>('thumb')
let observer: ResizeObserver | undefined

const STEP = new Map([
  ['ArrowRight', 1],
  ['ArrowDown', 1],
  ['ArrowLeft', -1],
  ['ArrowUp', -1],
])

function onKeydown(e: KeyboardEvent, index: number) {
  const n = props.options.length
  const step = STEP.get(e.key)
  const next = e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : step ? (index + step + n) % n : -1

  if (next === -1) return
  e.preventDefault()
  model.value = props.options[next].id
  const group = e.currentTarget instanceof HTMLElement ? e.currentTarget.parentElement : null
  group?.querySelectorAll<HTMLButtonElement>('[role="radio"]')[next]?.focus()
}

function place(instant: boolean) {
  const index = props.options.findIndex((o) => o.id === model.value)
  const option = group.value?.querySelectorAll<HTMLElement>('[role="radio"]')[index]

  if (!thumb.value || !option) return
  thumb.value.style.visibility = 'visible'
  slideThumb(thumb.value, option.offsetLeft, option.offsetWidth, instant)
}

watch(
  model,
  () => {
    place(false)

    if (group.value?.contains(document.activeElement)) {
      const index = props.options.findIndex((o) => o.id === model.value)
      const option = group.value.querySelectorAll<HTMLButtonElement>('[role="radio"]')[index]

      if (option && document.activeElement !== option) option.focus()
    }
  },
  { flush: 'post' },
)

onMounted(() => {
  place(true)

  observer = new ResizeObserver(() => place(true))

  if (group.value) observer.observe(group.value)
})

onBeforeUnmount(() => {
  observer?.disconnect()

  if (thumb.value) killAnimations(thumb.value)
})
</script>

<template>
  <div ref="group" :class="$style.segmented" role="radiogroup" :aria-label="label" :aria-keyshortcuts="keyshortcuts">
    <span ref="thumb" :class="$style.thumb" aria-hidden="true" />
    <button
      v-for="(o, i) in options"
      :key="o.id"
      type="button"
      role="radio"
      :aria-checked="model === o.id"
      :tabindex="model === o.id ? 0 : -1"
      :class="[$style.option, { [$style.on]: model === o.id }]"
      @click="model = o.id"
      @keydown="onKeydown($event, i)"
    >
      {{ o.label }}
    </button>
  </div>
</template>

<style module>
.segmented {
  position: relative;
  display: inline-flex;
  height: 34px;
  padding: var(--space-1);
  border-radius: var(--radius-full);
  background: var(--color-surface-sunken);
  box-shadow: var(--shadow-sunken);
}
.thumb {
  position: absolute;
  top: var(--space-1);
  bottom: var(--space-1);
  left: 0;
  visibility: hidden;
  border-radius: var(--radius-full);
  background: var(--color-surface-raised);
  box-shadow: var(--shadow-raised);
}
.option {
  position: relative;
  padding: 0 var(--space-4);
  border: 0;
  border-radius: var(--radius-full);
  background: transparent;
  color: var(--color-text-muted);
  font-weight: var(--type-body-medium-weight);
  white-space: nowrap;
  transition: color var(--motion-fast) var(--motion-ease-out);
}
.option:hover,
.option.on {
  color: var(--color-text);
}
.option:focus-visible {
  outline-offset: 0;
}
</style>

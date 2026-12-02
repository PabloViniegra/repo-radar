<script setup lang="ts">
import { onBeforeUnmount, onMounted, useTemplateRef, watch } from 'vue'
import { killAnimations, slideTo } from '@/animations'

defineProps<{
  id?: string
  ariaLabel?: string
  ariaDescribedby?: string
}>()

const checked = defineModel<boolean>({ required: true })

const knob = useTemplateRef<HTMLElement>('knob')

const TRAVEL = 14

function place(instant: boolean) {
  if (knob.value) slideTo(knob.value, checked.value ? TRAVEL : 0, instant)
}

watch(checked, () => place(false))

onMounted(() => place(true))

onBeforeUnmount(() => {
  if (knob.value) killAnimations(knob.value)
})
</script>

<template>
  <span :class="$style.switch">
    <input
      :id="id"
      v-model="checked"
      type="checkbox"
      role="switch"
      :aria-label="ariaLabel"
      :aria-describedby="ariaDescribedby"
      :class="$style.track"
    />
    <span ref="knob" :class="$style.knob" aria-hidden="true" />
  </span>
</template>

<style module>
.switch {
  position: relative;
  display: inline-flex;
  flex-shrink: 0;
}
.track {
  appearance: none;
  width: 32px;
  height: 18px;
  margin: 0;
  border-radius: var(--radius-full);
  background: var(--color-surface-sunken);
  box-shadow: var(--shadow-sunken);
  transition: background-color var(--motion-fast) var(--motion-ease-out);
}
.track:checked {
  background: var(--color-primary);
}
.knob {
  position: absolute;
  top: 2px;
  left: 2px;
  width: 14px;
  height: 14px;
  border-radius: var(--radius-full);
  background: var(--color-text-muted);
  box-shadow: var(--shadow-raised);
  pointer-events: none;
}
.track:checked + .knob {
  background: var(--color-on-primary);
}
</style>

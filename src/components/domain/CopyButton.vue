<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import { fadeOut, popoverIn, transitionHooks } from '@/animations'
import AppIcon from '@/components/ui/AppIcon.vue'
import { vTooltip } from '@/directives/tooltip'

const props = withDefaults(defineProps<{ text: string; label: string; iconSize?: number }>(), { iconSize: 12 })

const FEEDBACK_MS = 1500
const FEEDBACK = { copied: { icon: 'check', text: 'Copiado' }, failed: { icon: 'x', text: 'No se pudo copiar' } } as const

const swap = transitionHooks(popoverIn, fadeOut)
const status = ref<keyof typeof FEEDBACK | null>(null)
const feedback = computed(() => (status.value ? FEEDBACK[status.value] : null))
let timer: ReturnType<typeof setTimeout> | undefined

async function copy() {
  try {
    await navigator.clipboard.writeText(props.text)
    status.value = 'copied'
  } catch {
    status.value = 'failed'
  }

  clearTimeout(timer)
  timer = setTimeout(() => (status.value = null), FEEDBACK_MS)
}

onBeforeUnmount(() => clearTimeout(timer))
</script>

<template>
  <button type="button" :class="$style.copy" v-tooltip="feedback?.text ?? label" @click.stop="copy">
    <slot />
    <span :class="$style.icon">
      <Transition v-bind="swap">
        <AppIcon :key="status ?? 'copy'" :class="status && $style[status]" :name="feedback?.icon ?? 'copy'" :label="feedback?.text" :size="iconSize" />
      </Transition>
    </span>
  </button>
</template>

<style module>
/* Zero specificity so callers can restyle spacing and type through their own class. */
:where(.copy) {
  display: inline-flex;
  min-width: 0;
  align-items: center;
  gap: var(--space-1);
  padding: 0;
  border: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  cursor: pointer;
}
.icon {
  display: inline-grid;
  color: var(--color-text-subtle);
}
.icon > * {
  grid-area: 1 / 1;
}
.copy:hover .icon {
  color: var(--color-text);
}
.copied {
  color: var(--color-state-ok);
}
.failed {
  color: var(--color-state-alert);
}
</style>

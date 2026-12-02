<script setup lang="ts">
import { computed, ref, useTemplateRef, watch } from 'vue'
import { pulse, shimmer, spin, useAnimation } from '@/animations'
import AppIcon from '@/components/ui/AppIcon.vue'
import type { ActivitySummary } from '@/domain/eve'

const props = defineProps<{ activity: ActivitySummary }>()

const iconWrap = useTemplateRef<HTMLElement>('iconWrap')
const shimmerWrap = useTemplateRef<HTMLElement>('shimmerWrap')

const finished = ref(false)

const isWaiting = computed(() => props.activity.phase === 'waiting')
const showSkeleton = computed(() => props.activity.phase === 'thinking' || props.activity.phase === 'resuming')
const announcement = computed(() => (props.activity.active ? props.activity.label : finished.value ? 'Eve ha terminado' : ''))

watch(
  () => props.activity.active,
  (active, wasActive) => {
    finished.value = !active && wasActive
  },
)

useAnimation(
  iconWrap,
  (el, reduced) => {
    if (props.activity.active && !isWaiting.value && !reduced && el.firstElementChild) {
      spin(el.firstElementChild)
    }
  },
  () => `${props.activity.active}:${isWaiting.value}`,
)

useAnimation(
  shimmerWrap,
  (el, reduced) => {
    if (!showSkeleton.value) return

    if (reduced) pulse(el.children)
    else shimmer(el.querySelectorAll('[data-shimmer]'))
  },
  () => showSkeleton.value,
)
</script>

<template>
  <p :class="$style['sr-only']" role="status">{{ announcement }}</p>
  <div v-if="activity.active" :class="[$style.bar, { [$style['bar--waiting']]: isWaiting }]" aria-hidden="true">
    <div :class="$style.row">
      <span ref="iconWrap" :class="[$style.icon, isWaiting ? $style['icon-waiting'] : $style['icon-active']]">
        <AppIcon :name="isWaiting ? 'shield' : 'sync'" :size="14" />
      </span>
      <span class="t-caption truncate" :class="$style.label">{{ activity.label }}</span>
    </div>

    <div v-if="showSkeleton" ref="shimmerWrap" :class="$style.lines" aria-hidden="true">
      <span :class="$style.line" style="width: 78%"><span data-shimmer :class="$style.glow" /></span>
      <span :class="$style.line" style="width: 52%"><span data-shimmer :class="$style.glow" /></span>
    </div>
  </div>
</template>

<style module>
.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}
.bar {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  padding: var(--space-2) var(--space-3);
  border-radius: var(--radius-lg);
  background: var(--color-surface-raised);
}
.bar--waiting {
  background: var(--color-state-caution-container);
}
.row {
  display: flex;
  align-items: center;
  gap: var(--space-2);
}
.icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
}
.icon-active {
  color: var(--color-text-muted);
}
.icon-waiting {
  color: var(--color-state-caution);
}
.label {
  color: var(--color-text-muted);
}
.lines {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.line {
  display: block;
  height: 8px;
  border-radius: var(--radius-full);
  position: relative;
  overflow: hidden;
  background: var(--color-surface-raised);
}
.glow {
  position: absolute;
  inset: 0;
  background: linear-gradient(90deg, transparent 0%, var(--color-border-strong) 50%, transparent 100%);
  transform: translateX(-100%);
}
</style>

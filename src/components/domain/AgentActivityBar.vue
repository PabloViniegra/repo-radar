<script setup lang="ts">
import { computed, useTemplateRef } from 'vue'
import { shimmer, spin, useAnimation } from '@/animations'
import OctIcon from '@/components/ui/OctIcon.vue'
import type { ActivitySummary } from '@/domain/eve'

const props = defineProps<{ activity: ActivitySummary }>()

const iconWrap = useTemplateRef<HTMLElement>('iconWrap')
const shimmerWrap = useTemplateRef<HTMLElement>('shimmerWrap')

const isWaiting = computed(() => props.activity.phase === 'waiting')
const showSkeleton = computed(() => props.activity.phase === 'thinking' || props.activity.phase === 'resuming')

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
    if (showSkeleton.value && !reduced) shimmer(el.querySelectorAll('[data-shimmer]'))
  },
  () => showSkeleton.value,
)
</script>

<template>
  <div v-if="activity.active" :class="[$style.bar, { [$style['bar--waiting']]: isWaiting }]" role="status" aria-live="polite">
    <div :class="$style.row">
      <span ref="iconWrap" :class="[$style.icon, isWaiting ? $style['icon-waiting'] : $style['icon-active']]">
        <OctIcon :name="isWaiting ? 'shield' : 'sync'" :size="14" />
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
.bar {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  padding: var(--space-2) var(--space-3);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background: var(--color-surface-subtle);
}
.bar--waiting {
  border-color: color-mix(in srgb, var(--color-state-pending) 45%, var(--color-border));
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
  color: var(--color-state-info);
}
.icon-waiting {
  color: var(--color-state-pending);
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
  background: var(--color-surface-muted);
}
.glow {
  position: absolute;
  inset: 0;
  background: linear-gradient(90deg, transparent 0%, var(--color-border-strong) 50%, transparent 100%);
  transform: translateX(-100%);
}
</style>

<script setup lang="ts">
import { vPress } from '@/animations'
import OctIcon from './OctIcon.vue'

withDefaults(
  defineProps<{
    variant?: 'primary' | 'secondary' | 'ghost' | 'danger'
    size?: 'sm' | 'md' | 'lg'
    icon?: string
    /** Accessible label; required for icon-only buttons. */
    label?: string
    iconOnly?: boolean
    disabled?: boolean
    type?: 'button' | 'submit'
  }>(),
  { variant: 'secondary', size: 'md', type: 'button' },
)
</script>

<template>
  <button
    v-press
    :type="type"
    :class="[$style.btn, $style[`btn--${variant}`], $style[`btn--${size}`], { [$style['btn--icon']]: iconOnly }]"
    :disabled="disabled"
    :aria-label="label"
    :title="iconOnly ? label : undefined"
  >
    <OctIcon v-if="icon" :name="icon" :size="size === 'lg' ? 18 : 16" />
    <span v-if="!iconOnly && $slots.default"><slot /></span>
  </button>
</template>

<style module>
.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-2);
  border: 1px solid transparent;
  border-radius: var(--radius-md);
  font-weight: var(--type-body-medium-weight);
  white-space: nowrap;
  transition:
    background-color var(--motion-fast) var(--motion-ease-out),
    border-color var(--motion-fast) var(--motion-ease-out),
    color var(--motion-fast) var(--motion-ease-out),
    opacity var(--motion-fast) var(--motion-ease-out);
}
.btn:disabled {
  pointer-events: none;
}
.btn--sm {
  height: 28px;
  padding: 0 var(--space-2);
  font-size: var(--type-body-sm-size);
}
.btn--md {
  height: 32px;
  padding: 0 var(--space-3);
}
.btn--lg {
  height: 40px;
  padding: 0 var(--space-4);
}
.btn--icon {
  padding: 0;
  aspect-ratio: 1;
}

.btn--primary {
  background: var(--color-primary);
  color: var(--color-on-primary);
}
.btn--primary:hover {
  opacity: 0.9;
}
.btn--secondary {
  background: var(--color-surface);
  border-color: var(--color-border);
  color: var(--color-text);
}
.btn--secondary:hover {
  background: var(--color-surface-subtle);
  border-color: var(--color-border-strong);
}
.btn--ghost {
  background: transparent;
  color: var(--color-text-muted);
}
.btn--ghost:hover {
  background: var(--color-surface-subtle);
  color: var(--color-text);
}
.btn--danger {
  background: transparent;
  color: var(--color-state-closed);
}
.btn--danger:hover {
  background: var(--color-state-closed-container);
}
.btn--primary:active {
  opacity: 0.8;
}
.btn--secondary:active,
.btn--ghost:active {
  background: var(--color-surface-muted);
}
/* an inverted fill at half opacity reads as muddy grey; disabled drops to a flat neutral instead */
.btn--primary:disabled,
.btn--secondary:disabled {
  background: var(--color-surface-subtle);
  border-color: var(--color-border);
  color: var(--color-text-subtle);
}
.btn--ghost:disabled,
.btn--danger:disabled {
  color: var(--color-text-subtle);
}
</style>

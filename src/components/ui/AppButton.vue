<script setup lang="ts">
import type { IconName } from '@/domain/icons'
import { vPress } from '@/animations'
import { vTooltip } from '@/directives/tooltip'
import AppIcon from './AppIcon.vue'

type AppButtonBase = {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'signal'
  size?: 'sm' | 'md' | 'lg'
  hint?: string
  disabled?: boolean
  type?: 'button' | 'submit'
}

type IconOnlyButtonProps = AppButtonBase & {
  iconOnly: true
  icon: IconName
  label: string
}

type StandardButtonProps = AppButtonBase & {
  iconOnly?: false
  icon?: IconName
  label?: string
}

type AppButtonProps = IconOnlyButtonProps | StandardButtonProps

const { variant = 'secondary', size = 'md', type = 'button', iconOnly = false, icon, label, hint, disabled } = defineProps<AppButtonProps>()
</script>

<template>
  <button
    v-press
    :type="type"
    :class="[$style.btn, $style[`btn--${variant}`], $style[`btn--${size}`], { [$style['btn--icon']]: iconOnly }]"
    :disabled="disabled"
    :aria-label="label"
    v-tooltip="hint ?? (iconOnly ? label : null)"
  >
    <AppIcon v-if="icon" :name="icon" :size="size === 'lg' ? 18 : 16" />
    <span v-if="!iconOnly && $slots.default"><slot /></span>
  </button>
</template>

<style module>
.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-2);
  border: 0;
  border-radius: var(--radius-full);
  font-weight: var(--type-body-medium-weight);
  white-space: nowrap;
  transition:
    background-color var(--motion-fast) var(--motion-ease-out),
    color var(--motion-fast) var(--motion-ease-out),
    opacity var(--motion-fast) var(--motion-ease-out);
}
.btn:disabled {
  cursor: default;
}
.btn--sm {
  height: 28px;
  padding: 0 var(--space-3);
  font-size: var(--type-body-sm-size);
}
.btn--md {
  height: 32px;
  padding: 0 var(--space-4);
}
.btn--lg {
  height: 40px;
  padding: 0 var(--space-5);
}
.btn--ghost.btn--md {
  padding: 0 var(--space-3);
}
.btn--icon {
  padding: 0;
  aspect-ratio: 1;
}

.btn--primary {
  background: var(--color-primary);
  color: var(--color-on-primary);
}
.btn--primary:hover:not(:disabled) {
  opacity: 0.9;
}
.btn--secondary {
  background: var(--color-surface-raised);
  box-shadow: var(--shadow-raised);
  color: var(--color-text);
}
.btn--secondary:hover:not(:disabled) {
  background: color-mix(in srgb, var(--color-surface-raised) 92%, var(--color-text));
}
.btn--signal {
  background: var(--color-signal);
  color: var(--color-on-signal);
}
.btn--signal:hover:not(:disabled) {
  opacity: 0.9;
}
.btn--ghost {
  background: transparent;
  color: var(--color-text-muted);
}
.btn--ghost:hover:not(:disabled) {
  background: var(--color-surface-raised);
  color: var(--color-text);
}
.btn--danger {
  background: transparent;
  color: var(--color-state-alert);
}
.btn--danger:hover:not(:disabled) {
  background: var(--color-state-alert-container);
}
.btn--primary:active:not(:disabled),
.btn--signal:active:not(:disabled) {
  opacity: 0.8;
}
.btn--ghost:active:not(:disabled) {
  background: var(--color-surface-raised);
}
/* an inverted fill at half opacity reads as muddy grey; disabled drops to a flat neutral instead */
.btn--primary:disabled,
.btn--secondary:disabled,
.btn--signal:disabled {
  background: var(--color-surface-raised);
  box-shadow: none;
  color: var(--color-text-subtle);
}
.btn--ghost:disabled,
.btn--danger:disabled {
  color: var(--color-text-subtle);
}
</style>

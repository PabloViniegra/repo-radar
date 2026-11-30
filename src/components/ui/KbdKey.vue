<template>
  <kbd :class="$style.kbd"><slot /></kbd>
</template>

<style module>
.kbd {
  display: inline-flex;
  align-items: center;
  height: 18px;
  padding: 0 var(--space-1);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: var(--color-surface-subtle);
  color: var(--color-text-muted);
  font-family: var(--font-mono);
  font-size: var(--type-mono-sm-size);
  line-height: var(--type-mono-sm-line);
}
</style>

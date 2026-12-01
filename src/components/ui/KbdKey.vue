<template>
  <kbd :class="$style.kbd"><slot /></kbd>
</template>

<style module>
.kbd {
  display: inline-flex;
  align-items: center;
  height: 18px;
  padding: 0 5px;
  border-radius: var(--radius-sm);
  background: var(--color-surface-raised);
  color: var(--color-text-muted);
  font-family: var(--font-mono);
  font-size: var(--type-mono-sm-size);
  line-height: var(--type-mono-sm-line);
}
</style>

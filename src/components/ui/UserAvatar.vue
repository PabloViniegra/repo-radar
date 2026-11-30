<script setup lang="ts">
withDefaults(defineProps<{ src: string; login: string; size?: number }>(), { size: 20 })
</script>

<template>
  <img
    :class="$style.avatar"
    :src="`${src}${src.includes('?') ? '&' : '?'}s=${size * 2}`"
    :alt="login"
    :title="login"
    :width="size"
    :height="size"
    loading="lazy"
    draggable="false"
  />
</template>

<style module>
.avatar {
  flex-shrink: 0;
  border-radius: var(--radius-full);
  background: var(--color-surface-muted);
  box-shadow: 0 0 0 1px var(--color-border);
}
</style>

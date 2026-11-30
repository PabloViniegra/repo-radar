<script setup lang="ts">
defineProps<{ trigger: string | number | null }>()
</script>

<template>
  <span :class="$style.anchor" aria-hidden="true">
    <span v-if="trigger !== null" :key="trigger" :class="$style.ring" />
  </span>
</template>

<style module>
.anchor {
  position: absolute;
  inset: 0;
  pointer-events: none;
}
.ring {
  position: absolute;
  inset: 0;
  border-radius: var(--radius-full);
  border: 1.5px solid currentColor;
  opacity: 0;
  animation: ping 900ms var(--motion-ease-out);
}
@keyframes ping {
  from {
    opacity: 0.7;
    transform: scale(1);
  }
  to {
    opacity: 0;
    transform: scale(2.6);
  }
}
@media (prefers-reduced-motion: reduce) {
  .ring {
    display: none;
  }
}
</style>

<script setup lang="ts">
withDefaults(defineProps<{ rows?: number }>(), { rows: 6 })
</script>

<template>
  <div class="card list" aria-busy="true" aria-label="Loading">
    <div v-for="i in rows" :key="i" class="row">
      <span :class="[$style.sk, $style['sk-dot']]" />
      <span :class="$style.sk" :style="{ width: `${140 + ((i * 53) % 120)}px` }" />
      <span :class="[$style.sk, $style['sk-sm']]" />
      <span :class="$style.spacer" />
      <span :class="[$style.sk, $style['sk-sm']]" />
    </div>
  </div>
</template>

<style module>
.sk {
  display: inline-block;
  height: 10px;
  border-radius: var(--radius-full);
  background: linear-gradient(90deg, var(--color-surface-subtle) 0%, var(--color-surface-muted) 50%, var(--color-surface-subtle) 100%);
  background-size: 200% 100%;
  animation: shimmer 1.4s linear infinite;
}
.sk-dot {
  width: 8px;
  height: 8px;
}
.sk-sm {
  width: 56px;
}
.spacer {
  flex: 1;
}
@keyframes shimmer {
  from {
    background-position: 200% 0;
  }
  to {
    background-position: -200% 0;
  }
}
</style>

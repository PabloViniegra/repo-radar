<script setup lang="ts">
import { ref, watch } from 'vue'
import { vTooltip } from '@/directives/tooltip'

const props = withDefaults(defineProps<{ src: string; login: string; size?: number }>(), { size: 20 })

const failed = ref(false)

watch(() => props.src, () => (failed.value = false))
</script>

<template>
  <span
    v-if="failed"
    :class="[$style.avatar, $style.fallback]"
    :style="{ width: `${size}px`, height: `${size}px` }"
    role="img"
    :aria-label="login"
    v-tooltip="login"
  >{{ login.charAt(0) }}</span>
  <img
    v-else
    :class="$style.avatar"
    :src="`${src}${src.includes('?') ? '&' : '?'}s=${size * 2}`"
    :alt="login"
    v-tooltip="login"
    :width="size"
    :height="size"
    loading="lazy"
    draggable="false"
    @error="failed = true"
  />
</template>

<style module>
.avatar {
  flex-shrink: 0;
  border-radius: var(--radius-full);
  background: var(--color-surface-raised);
  box-shadow: 0 0 0 1px var(--color-border);
}
.fallback {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: var(--color-text-muted);
  font-size: var(--type-caption-size);
  font-weight: var(--type-body-medium-weight);
  line-height: 1;
  text-transform: uppercase;
}
</style>

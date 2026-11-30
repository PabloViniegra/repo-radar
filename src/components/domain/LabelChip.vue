<script setup lang="ts">
import { computed } from 'vue'
import { labelStyle } from '@/domain/color'
import { useSettingsStore } from '@/stores/settings'

const props = defineProps<{ name: string; color: string }>()
const settings = useSettingsStore()
const style = computed(() => labelStyle(props.color, settings.resolvedTheme))
</script>

<template>
  <span class="truncate" :class="$style.label" :style="style" :title="name">{{ name }}</span>
</template>

<style module>
.label {
  display: inline-block;
  max-width: 140px;
  height: 20px;
  padding: 0 var(--space-2);
  border: 1px solid;
  border-radius: var(--radius-full);
  font-size: var(--type-caption-size);
  line-height: var(--type-body-sm-line);
  font-weight: var(--type-body-medium-weight);
}
</style>

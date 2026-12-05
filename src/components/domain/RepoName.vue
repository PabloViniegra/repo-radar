<script setup lang="ts">
import { computed } from 'vue'
import { vTooltip } from '@/directives/tooltip'

const props = defineProps<{ full: string; strong?: boolean }>()

const parts = computed(() => {
  const i = props.full.indexOf('/')

  return i === -1 ? { owner: '', name: props.full } : { owner: props.full.slice(0, i + 1), name: props.full.slice(i + 1) }
})
</script>

<template>
  <span class="repo-name truncate" v-tooltip="full">
    <span class="muted">{{ parts.owner }}</span><span :class="strong ? 't-title' : null">{{ parts.name }}</span>
  </span>
</template>

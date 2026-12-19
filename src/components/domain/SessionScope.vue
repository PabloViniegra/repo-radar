<script setup lang="ts">
/**
 * Mounted only while signed in, so change notifications and global shortcuts
 * start and stop together with the session.
 */
import { onBeforeUnmount } from 'vue'
import { usePalette } from '@/composables/useOverlays'
import { useShortcuts } from '@/composables/useShortcuts'
import { useSyncChanges } from '@/queries/useSyncChanges'
import { usePeekStore } from '@/stores/peek'

const palette = usePalette()
const peek = usePeekStore()

useSyncChanges()

useShortcuts()

onBeforeUnmount(() => {
  palette.hide()
  peek.close()
})
</script>

<template>
  <slot />
</template>

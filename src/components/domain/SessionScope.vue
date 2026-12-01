<script setup lang="ts">
/**
 * Mounted only while signed in, so change notifications and global shortcuts
 * start and stop together with the session.
 */
import { onBeforeUnmount } from 'vue'
import { usePalette } from '@/composables/usePalette'
import { useShortcuts } from '@/composables/useShortcuts'
import { useSyncChanges } from '@/queries/useSyncChanges'

const palette = usePalette()

useSyncChanges()

useShortcuts()

onBeforeUnmount(palette.hide)
</script>

<template>
  <slot />
</template>

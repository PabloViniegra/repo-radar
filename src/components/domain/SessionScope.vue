<script setup lang="ts">
/**
 * Mounted only while signed in, so change notifications and global shortcuts
 * start and stop together with the session.
 */
import { useShortcuts } from '@/composables/useShortcuts'
import { useSyncChanges } from '@/queries/useSyncChanges'

useSyncChanges()

useShortcuts()
</script>

<template>
  <slot />
</template>

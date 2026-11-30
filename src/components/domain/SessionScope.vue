<script setup lang="ts">
/**
 * Mounted only while signed in, so polling and global shortcuts start and
 * stop together with the session.
 */
import { usePolling } from '@/composables/usePolling'
import { useShortcuts } from '@/composables/useShortcuts'

usePolling()

useShortcuts()
</script>

<template>
  <slot />
</template>

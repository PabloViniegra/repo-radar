<script setup lang="ts">
import StatusBadge from '@/components/ui/StatusBadge.vue'
import RepoName from './RepoName.vue'
import type { StateMeta } from '@/domain/state'
import { openExternal } from '@/platform/tauri'

defineProps<{ href: string; meta: StateMeta; title: string; repo: string | null }>()
</script>

<template>
  <div class="row" :class="$style['insight-row']">
    <a :href="href" data-row draggable="false" :class="$style.link" @click.prevent="openExternal(href)">
      <StatusBadge :meta="meta" compact />

      <div :class="$style.main">
        <div :class="$style.line">
          <span class="truncate" :class="$style.title">{{ title }}</span>
        </div>
        <div class="t-body-sm" :class="$style.line">
          <RepoName v-if="repo" :full="repo" />
          <slot />
        </div>
      </div>

      <slot name="aside" />
    </a>
    <slot name="actions" />
  </div>
</template>

<style module>
.insight-row {
  min-height: 56px;
}
.insight-row:hover,
.insight-row:has(.link:focus-visible) {
  background: var(--color-surface-raised);
}
.link {
  display: flex;
  flex: 1;
  align-items: center;
  align-self: stretch;
  gap: var(--space-3);
  min-width: 0;
  color: inherit;
  text-decoration: none;
}
.link:focus-visible {
  outline-offset: -2px;
  border-radius: var(--radius-lg);
}
.main {
  display: flex;
  flex-direction: column;
  gap: 2px;
  flex: 1;
  min-width: 0;
}
.line {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  min-width: 0;
}
.title {
  font-weight: var(--type-body-medium-weight);
}
</style>

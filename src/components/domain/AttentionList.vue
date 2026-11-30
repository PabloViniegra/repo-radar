<script setup lang="ts">
import { computed } from 'vue'
import OctIcon from '@/components/ui/OctIcon.vue'
import RepoName from './RepoName.vue'
import type { AttentionItem } from '@/domain/attention'
import { absoluteTime, relativeTime } from '@/domain/time'
import { useNow } from '@/composables/useNow'
import { openExternal } from '@/platform/tauri'

const now = useNow()

const props = withDefaults(defineProps<{ items: AttentionItem[]; limit?: number }>(), { limit: 6 })
const visible = computed(() => props.items.slice(0, props.limit))
const tick = computed(() => now.value)
</script>

<template>
  <div class="card">
    <div v-if="!visible.length" :class="$style.clear">
      <OctIcon name="check-circle" :size="16" :class="$style.ok" />
      <span class="t-title">All clear</span>
      <span class="t-body-sm muted">No failing CI, pending reviews or stalled PRs.</span>
    </div>
    <div v-else class="list">
      <div
        v-for="item in visible"
        :key="item.id"
        class="row"
        data-row
        tabindex="0"
        role="link"
        @click="openExternal(item.url)"
        @keydown.enter="openExternal(item.url)"
      >
        <OctIcon :name="item.icon" :class="$style[`c-${item.state}`]" :label="item.title" />
        <RepoName :class="$style.repo" :full="item.repo" strong />
        <span :class="$style.title">{{ item.title }}</span>
        <span class="truncate muted t-body-sm" :class="$style.detail" :title="item.detail">{{ item.detail !== item.repo ? item.detail : '' }}</span>
        <span class="t-body-sm subtle" :class="$style.time" :title="absoluteTime(item.at)">{{ relativeTime(item.at, tick) }}</span>
      </div>
      <p v-if="items.length > limit" class="t-caption subtle" :class="$style.more">+{{ items.length - limit }} more</p>
    </div>
  </div>
</template>

<style module>
.clear {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  padding: var(--space-4);
}
.ok {
  color: var(--color-state-open);
}
.repo {
  width: 200px;
  flex-shrink: 0;
}
.title {
  white-space: nowrap;
}
.detail {
  flex: 1;
}
.time {
  white-space: nowrap;
}
.more {
  padding: var(--space-2) var(--space-3);
}
.c-closed {
  color: var(--color-state-closed);
}
.c-pending {
  color: var(--color-state-pending);
}
.c-draft {
  color: var(--color-state-draft);
}
.c-open {
  color: var(--color-state-open);
}
</style>

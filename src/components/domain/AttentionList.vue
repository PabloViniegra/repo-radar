<script setup lang="ts">
import { computed, ref } from 'vue'
import OctIcon from '@/components/ui/OctIcon.vue'
import RadarPing from '@/components/ui/RadarPing.vue'
import RepoName from './RepoName.vue'
import type { AttentionItem } from '@/domain/attention'
import { absoluteTime, relativeTime } from '@/domain/time'
import { useNow } from '@/composables/useNow'
import { openExternal } from '@/platform/tauri'

const now = useNow()

const props = withDefaults(defineProps<{ items: AttentionItem[]; limit?: number }>(), { limit: 6 })
const expanded = ref(false)
const hidden = computed(() => Math.max(0, props.items.length - props.limit))
const visible = computed(() => (expanded.value ? props.items : props.items.slice(0, props.limit)))
const tick = computed(() => now.value)
</script>

<template>
  <div class="card">
    <div v-if="!visible.length" :class="$style.clear">
      <span :class="$style.ok">
        <OctIcon name="check-circle" :size="16" />
        <RadarPing trigger="clear" />
      </span>
      <span class="t-title">Nothing needs attention</span>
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
        <OctIcon :name="item.icon" :class="$style[`c-${item.state}`]" />
        <RepoName :class="$style.repo" :full="item.repo" strong />
        <span :class="$style.title">{{ item.title }}</span>
        <span class="truncate muted t-body-sm" :class="$style.detail" :title="item.detail">{{ item.detail !== item.repo ? item.detail : '' }}</span>
        <span class="t-body-sm subtle" :class="$style.time" :title="absoluteTime(item.at)">{{ relativeTime(item.at, tick) }}</span>
      </div>
      <button v-if="hidden" type="button" class="t-body-sm" :class="$style.more" :aria-expanded="expanded" @click="expanded = !expanded">
        {{ expanded ? 'Show fewer' : `Show ${hidden} more` }}
      </button>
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
  position: relative;
  display: inline-flex;
  color: var(--color-state-open);
}
.repo {
  flex: 0 0 220px;
  min-width: 0;
}
.title {
  white-space: nowrap;
}
.detail {
  flex: 1;
}
.time {
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}
.more {
  width: 100%;
  padding: var(--space-2) var(--space-3);
  border: 0;
  border-top: 1px solid var(--color-border);
  background: transparent;
  color: var(--color-text-muted);
  text-align: left;
  transition:
    background-color var(--motion-fast) var(--motion-ease-out),
    color var(--motion-fast) var(--motion-ease-out);
}
.more:hover {
  color: var(--color-text);
  background: var(--color-surface-subtle);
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

<script setup lang="ts">
import { computed } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import StatusBadge from '@/components/ui/StatusBadge.vue'
import LabelChip from '@/components/domain/LabelChip.vue'
import AvatarGroup from '@/components/ui/AvatarGroup.vue'
import RepoName from './RepoName.vue'
import type { Issue } from '@/domain/types'
import { issueMeta } from '@/domain/state'
import { absoluteTime, relativeTime } from '@/domain/time'
import { useNow } from '@/composables/useNow'
import { openExternal } from '@/platform/tauri'
import { vTooltip } from '@/directives/tooltip'

const now = useNow()

const props = defineProps<{ issue: Issue }>()
const state = computed(() => issueMeta(props.issue))

const updated = computed(() => {
  void now.value

  return relativeTime(props.issue.updatedAt)
})
</script>

<template>
  <div class="row" :class="$style['issue-row']">
    <a :href="issue.url" data-row :class="$style.link" @click.prevent="openExternal(issue.url)">
      <StatusBadge :meta="state" compact />

      <div :class="$style.main">
        <div :class="$style['title-line']">
          <span class="truncate" :class="$style.title" v-tooltip="issue.title">{{ issue.title }}</span>
          <span class="subtle t-body-sm">#{{ issue.number }}</span>
        </div>
        <div class="t-body-sm" :class="$style['sub-line']">
          <RepoName :full="issue.repo" />
          <LabelChip v-for="label in issue.labels.slice(0, 3)" :key="label.name" :name="label.name" :color="label.color" />
        </div>
      </div>

      <span v-if="issue.comments" class="subtle t-body-sm" :class="$style.comments" v-tooltip="`${issue.comments} ${issue.comments === 1 ? 'comentario' : 'comentarios'}`">
        <AppIcon name="comment" :size="14" />{{ issue.comments }}
      </span>

      <AvatarGroup :people="issue.assignees" />

      <span class="t-body-sm subtle" :class="$style.time" v-tooltip="absoluteTime(issue.updatedAt)">{{ updated }}</span>
    </a>
  </div>
</template>

<style module>
.issue-row {
  min-height: 56px;
}
.issue-row:hover {
  background: var(--color-surface-raised);
}
.issue-row:has(.link:focus-visible) {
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
.title-line,
.sub-line {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  min-width: 0;
}
.title-line {
  align-items: baseline;
}
.title {
  font-weight: var(--type-body-medium-weight);
}
.comments {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-variant-numeric: tabular-nums;
}
.time {
  width: 64px;
  text-align: right;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}
</style>

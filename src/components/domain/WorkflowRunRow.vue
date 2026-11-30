<script setup lang="ts">
import { computed } from 'vue'
import StatusBadge from '@/components/ui/StatusBadge.vue'
import RepoName from './RepoName.vue'
import type { WorkflowRun } from '@/domain/types'
import { isRunActive, isRunFailed, runMeta } from '@/domain/state'
import { absoluteTime, duration, relativeTime } from '@/domain/time'
import { useNow } from '@/composables/useNow'
import { openExternal } from '@/platform/tauri'

const now = useNow()

const props = defineProps<{ run: WorkflowRun }>()

const meta = computed(() => runMeta(props.run))
const failed = computed(() => isRunFailed(props.run))

const timing = computed(() => {
  void now.value
  const active = isRunActive(props.run)

  return {
    duration: duration(props.run.startedAt ?? props.run.createdAt, active ? null : props.run.updatedAt),
    ago: relativeTime(props.run.updatedAt),
  }
})
</script>

<template>
  <div
    class="row" :class="[$style['run-row'], { [$style['run-row--failed']]: failed }]"
    data-row
    tabindex="0"
    role="link"
    @click="openExternal(run.url)"
    @keydown.enter="openExternal(run.url)"
  >
    <StatusBadge :meta="meta" compact />

    <div :class="$style.main">
      <div :class="$style['title-line']">
        <span class="truncate" :class="$style.title">{{ run.name }}</span>
        <span class="subtle t-body-sm">#{{ run.runNumber }}</span>
      </div>
      <div class="t-body-sm" :class="$style['sub-line']">
        <RepoName :full="run.repo" />
        <span class="subtle truncate" :title="run.title">{{ run.title }}</span>
      </div>
    </div>

    <span class="t-mono truncate" :class="$style.branch" :title="run.branch">{{ run.branch }}</span>
    <span class="t-mono subtle selectable" :class="$style.sha" :title="run.sha">{{ run.sha.slice(0, 7) }}</span>
    <span class="t-body-sm subtle" :class="$style.event">{{ run.event.replace(/_/g, ' ') }}</span>
    <span class="t-mono muted" :class="$style.dur">{{ timing.duration }}</span>
    <span class="t-body-sm subtle" :class="$style.time" :title="absoluteTime(run.updatedAt)">{{ timing.ago }}</span>
  </div>
</template>

<style module>
.run-row {
  min-height: 56px;
  box-shadow: inset 0 0 0 transparent;
}
.run-row--failed {
  box-shadow: inset 2px 0 0 var(--color-state-closed);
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
.branch {
  max-width: 160px;
  padding: 0 6px;
  border-radius: var(--radius-sm);
  background: var(--color-surface-subtle);
  border: 1px solid var(--color-border);
  font-size: var(--type-caption-size);
}
.sha {
  width: 64px;
  font-size: var(--type-caption-size);
}
.event {
  width: 96px;
  white-space: nowrap;
}
.dur {
  width: 64px;
  text-align: right;
  font-size: var(--type-caption-size);
}
.time {
  width: 64px;
  text-align: right;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}
</style>

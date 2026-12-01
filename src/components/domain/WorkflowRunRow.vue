<script setup lang="ts">
import { computed } from 'vue'
import OctIcon from '@/components/ui/OctIcon.vue'
import StatusBadge from '@/components/ui/StatusBadge.vue'
import RepoName from './RepoName.vue'
import type { WorkflowRun } from '@/domain/types'
import { isRunActive, isRunFailed, runMeta } from '@/domain/state'
import { absoluteTime, duration, relativeTime } from '@/domain/time'
import { useNow } from '@/composables/useNow'
import { openExternal } from '@/platform/tauri'
import { useAgentStore } from '@/stores/agent'

const now = useNow()

const props = defineProps<{ run: WorkflowRun }>()
const agent = useAgentStore()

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
  <div class="row" :class="[$style['run-row'], { [$style['run-row--failed']]: failed }]">
    <a :href="run.url" data-row draggable="false" :class="$style.link" @click.prevent="openExternal(run.url)">
      <StatusBadge :meta="meta" compact />

      <div :class="$style.main">
        <div :class="$style['title-line']">
          <span class="truncate" :class="$style.title">{{ run.name }}</span>
          <span class="subtle t-body-sm">#{{ run.runNumber }}</span>
        </div>
        <div class="t-body-sm" :class="$style['sub-line']">
          <RepoName :full="run.repo" />
          <span class="subtle truncate" :class="$style.message" :title="run.title">{{ run.title }}</span>
        </div>
      </div>

      <span class="t-mono truncate" :class="$style.branch" :title="run.branch">{{ run.branch }}</span>
      <span class="t-mono subtle selectable" :class="$style.sha" :title="run.sha">{{ run.sha.slice(0, 7) }}</span>
      <span class="t-body-sm subtle" :class="$style.event">{{ run.event.replace(/_/g, ' ') }}</span>
      <span class="t-mono muted" :class="$style.dur">{{ timing.duration }}</span>
      <span class="t-body-sm subtle" :class="$style.time" :title="absoluteTime(run.updatedAt)">{{ timing.ago }}</span>
    </a>
    <button
      :class="$style.ask"
      aria-label="Preguntar a Eve sobre esta ejecución"
      title="Preguntar a Eve"
      @click.stop="agent.askAbout({ kind: 'run', run })"
    >
      <OctIcon name="sparkle-fill" :size="14" />
    </button>
  </div>
</template>

<style module>
.run-row {
  --size-row: var(--size-workflow-row);
  box-shadow: inset 0 0 0 transparent;
}
.run-row--failed {
  box-shadow: inset 2px 0 0 var(--color-state-closed);
}
.run-row:hover {
  background: var(--color-surface-subtle);
}
.run-row:has(.link:focus-visible) {
  background: var(--color-surface-muted);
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
  border-radius: 0;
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
.message {
  flex: 1 1 0;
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
@container content (max-width: 760px) {
  .sha,
  .event {
    display: none;
  }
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
.ask {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border: 0;
  border-radius: var(--radius-md);
  background: transparent;
  color: var(--color-text-subtle);
  opacity: 0;
  transition: opacity var(--motion-fast) var(--motion-ease-out);
}
.run-row:hover .ask,
.run-row:focus-within .ask,
.ask:focus-visible {
  opacity: 1;
}
.ask:hover {
  background: var(--color-surface-muted);
  color: var(--color-text);
}
</style>

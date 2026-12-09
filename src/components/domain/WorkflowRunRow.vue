<script setup lang="ts">
import { computed } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import StatusBadge from '@/components/ui/StatusBadge.vue'
import StatusBar from '@/components/ui/StatusBar.vue'
import RepoName from './RepoName.vue'
import RerunButton from './RerunButton.vue'
import type { WorkflowRun } from '@/domain/types'
import { isRunActive, isRunFailed, runMeta } from '@/domain/state'
import { historyEntries, historySummary, historyUntil, rerunMode, runEventLabel } from '@/domain/runs'
import { absoluteTime, duration, relativeTime } from '@/domain/time'
import { useNow } from '@/composables/useNow'
import { openExternal } from '@/platform/tauri'
import { useRetryRecovery } from '@/queries/github'
import { useAgentStore } from '@/stores/agent'
import { usePeekStore } from '@/stores/peek'
import { vTooltip } from '@/directives/tooltip'

const now = useNow()

const props = defineProps<{ run: WorkflowRun; history?: WorkflowRun[] }>()
const agent = useAgentStore()
const peek = usePeekStore()

const meta = computed(() => runMeta(props.run))
const failed = computed(() => isRunFailed(props.run))
const rerun = computed(() => rerunMode(props.run))
const recovered = useRetryRecovery(computed(() => props.run))
const past = computed(() => (props.history ? historyUntil(props.history, props.run) : []))
const pastSummary = computed(() => historySummary(past.value))
const pastEntries = computed(() => historyEntries(past.value))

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
          <span class="subtle truncate" :class="$style.message" v-tooltip="run.title">{{ run.title }}</span>
        </div>
        <span v-if="recovered" class="t-body-sm" :class="$style.recovered">Pasó al reintentar</span>
      </div>

      <StatusBar v-if="past.length > 1" :class="$style.history" :label="pastSummary" :entries="pastEntries" :current-id="String(run.id)" />
      <span v-else :class="$style.history" />
      <span class="t-mono truncate" :class="$style.branch" v-tooltip="run.branch">{{ run.branch }}</span>
      <span class="t-mono subtle selectable" :class="$style.sha" v-tooltip="run.sha">{{ run.sha.slice(0, 7) }}</span>
      <span class="t-body-sm subtle" :class="$style.event">{{ runEventLabel(run.event) }}</span>
      <span class="t-mono muted" :class="$style.dur">{{ timing.duration }}</span>
      <span class="t-body-sm subtle" :class="$style.time" v-tooltip="absoluteTime(run.updatedAt)">{{ timing.ago }}</span>
    </a>
    <button
      data-peek
      :class="$style.ask"
      aria-label="Inspección rápida de esta ejecución"
      v-tooltip="'Inspección rápida (Espacio)'"
      @click.stop="peek.toggle({ kind: 'run', run })"
    >
      <AppIcon name="eye" :size="14" />
    </button>
    <RerunButton v-if="rerun" :class="$style.ask" :run="run" :mode="rerun" />
    <span v-else :class="$style.slot" aria-hidden="true" />
    <button
      v-if="agent.configured"
      :class="$style.ask"
      aria-label="Preguntar a Eve sobre esta ejecución"
      v-tooltip="'Preguntar a Eve'"
      @click.stop="agent.askAbout({ kind: 'run', run })"
    >
      <AppIcon name="sparkle-fill" :size="14" />
    </button>
  </div>
</template>

<style module>
.run-row {
  --size-row: var(--size-workflow-row);
}
.run-row--failed {
  background: var(--color-surface-raised);
}
.run-row:hover {
  background: var(--color-surface-raised);
}
.run-row:has(.link:focus-visible) {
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
.message {
  flex: 1 1 0;
}
.title {
  font-weight: var(--type-body-medium-weight);
}
.recovered {
  color: var(--color-state-caution);
}
.branch {
  max-width: 160px;
  padding: 0 6px;
  border-radius: var(--radius-sm);
  background: var(--color-background);
  font-size: var(--type-caption-size);
}
.sha {
  width: 64px;
  font-size: var(--type-caption-size);
}
.history {
  width: 58px;
  flex-shrink: 0;
}
.event {
  width: 96px;
  white-space: nowrap;
}
@container content (max-width: 760px) {
  .sha,
  .event,
  .history {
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
  border-radius: var(--radius-full);
  background: transparent;
  color: var(--color-text-subtle);
}
.slot {
  flex-shrink: 0;
  width: 28px;
}
.ask[aria-disabled='true'] {
  cursor: progress;
}
.ask[data-state='error'] {
  color: var(--color-state-alert);
}
.ask:hover {
  background: var(--color-surface);
  color: var(--color-text);
}
</style>

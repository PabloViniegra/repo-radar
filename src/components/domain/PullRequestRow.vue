<script setup lang="ts">
import { computed } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import StatusBadge from '@/components/ui/StatusBadge.vue'
import LabelChip from '@/components/domain/LabelChip.vue'
import UserAvatar from '@/components/ui/UserAvatar.vue'
import AutoMergeButton from './AutoMergeButton.vue'
import RepoName from './RepoName.vue'
import type { PullRequest } from '@/domain/types'
import { canEnableAutoMerge, isReadyToShip } from '@/domain/prs'
import { ciMeta, prMeta, reviewMeta, type StateMeta } from '@/domain/state'
import { absoluteTime, relativeTime } from '@/domain/time'
import { useNow } from '@/composables/useNow'
import { openExternal } from '@/platform/tauri'
import { useDashboard } from '@/queries/useDashboard'
import { useAgentStore } from '@/stores/agent'
import { usePeekStore } from '@/stores/peek'
import { vFlash } from '@/animations'

const now = useNow()

const props = defineProps<{ pr: PullRequest }>()
const dashboard = useDashboard()
const agent = useAgentStore()
const peek = usePeekStore()

const READY_META: StateMeta = { state: 'ok', icon: 'git-merge', label: 'Lista para mergear' }
const AUTO_MERGE_META: StateMeta = { state: 'ok', icon: 'git-merge', label: 'Auto-merge' }

const state = computed(() => prMeta(props.pr))
const ci = computed(() => ciMeta(props.pr.ci))
const ready = computed(() => isReadyToShip(props.pr))
const review = computed(() => (ready.value ? READY_META : reviewMeta(props.pr.reviewDecision)))

const updated = computed(() => {
  void now.value

  return relativeTime(props.pr.updatedAt)
})
</script>

<template>
  <div v-flash="dashboard.changed.has(pr.id)" class="row" :class="$style['pr-row']">
    <a :href="pr.url" data-row :class="$style.link" @click.prevent="openExternal(pr.url)">
      <StatusBadge :meta="state" compact />

      <div :class="$style.main">
        <div :class="$style['title-line']">
          <span class="truncate" :class="[$style.title, { [$style.draft]: pr.isDraft }]" :title="pr.title">{{ pr.title }}</span>
          <span class="subtle t-body-sm">#{{ pr.number }}</span>
        </div>
        <div class="t-body-sm" :class="$style['sub-line']">
          <RepoName :full="pr.repo" />
          <LabelChip v-for="label in pr.labels.slice(0, 3)" :key="label.name" :name="label.name" :color="label.color" />
        </div>
      </div>

      <div :class="$style.signals">
        <StatusBadge v-if="ci" :meta="ci" compact />
        <StatusBadge v-if="review && pr.reviewDecision !== 'REVIEW_REQUIRED'" :meta="review" />
        <StatusBadge v-if="pr.autoMerge" :meta="AUTO_MERGE_META" />
        <span v-if="pr.comments" class="subtle t-body-sm" :class="$style.comments" :title="`${pr.comments} ${pr.comments === 1 ? 'comentario' : 'comentarios'}`">
          <AppIcon name="comment" :size="14" />{{ pr.comments }}
        </span>
      </div>

      <UserAvatar v-if="pr.author" :src="pr.author.avatarUrl" :login="pr.author.login" />
      <span class="t-body-sm subtle" :class="$style.time" :title="absoluteTime(pr.updatedAt)">{{ updated }}</span>
    </a>
    <AutoMergeButton v-if="canEnableAutoMerge(pr)" :class="$style.ask" :pr="pr" />
    <button
      data-peek
      :class="$style.ask"
      aria-label="Inspección rápida de este pull request"
      title="Inspección rápida (Espacio)"
      @click.stop="peek.toggle({ kind: 'pr', pr })"
    >
      <AppIcon name="eye" :size="14" />
    </button>
    <button
      :class="$style.ask"
      aria-label="Preguntar a Eve sobre este pull request"
      title="Preguntar a Eve"
      @click.stop="agent.askAbout({ kind: 'pr', pr })"
    >
      <AppIcon name="sparkle-fill" :size="14" />
    </button>
  </div>
</template>

<style module>
.pr-row {
  min-height: 56px;
}
.pr-row:hover {
  background: var(--color-surface-raised);
}
.pr-row:has(.link:focus-visible) {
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
.title.draft {
  color: var(--color-text-muted);
}
.signals {
  display: flex;
  align-items: center;
  gap: var(--space-2);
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
  opacity: 0;
  transition: opacity var(--motion-fast) var(--motion-ease-out);
}
.pr-row:hover .ask,
.pr-row:focus-within .ask,
.ask:focus-visible,
.ask[data-state] {
  opacity: 1;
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

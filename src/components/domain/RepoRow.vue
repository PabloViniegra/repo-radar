<script setup lang="ts">
import { computed } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import StatusDot from '@/components/ui/StatusDot.vue'
import StatusBadge from '@/components/ui/StatusBadge.vue'
import RepoName from './RepoName.vue'
import type { Repo } from '@/domain/types'
import { ciMeta } from '@/domain/state'
import { languageIcon } from '@/domain/languages'
import { absoluteTime, relativeTime } from '@/domain/time'
import { useNow } from '@/composables/useNow'
import { openExternal } from '@/platform/tauri'
import { useDashboard } from '@/queries/useDashboard'
import { vFlash } from '@/animations'
import { useAgentStore } from '@/stores/agent'
import { useSettingsStore } from '@/stores/settings'
import { vTooltip } from '@/directives/tooltip'

const now = useNow()

const props = defineProps<{ repo: Repo }>()
const dashboard = useDashboard()
const settings = useSettingsStore()
const agent = useAgentStore()

const health = computed(() => dashboard.healthById.get(props.repo.id))
const ci = computed(() => ciMeta(props.repo.ci))
const pinned = computed(() => settings.isPinned(props.repo.nameWithOwner))

const caption = computed(() => (health.value?.captioned ? health.value.label : null))

const label = computed(() =>
  [
    props.repo.nameWithOwner,
    props.repo.isPrivate && 'privado',
    props.repo.isArchived && 'archivado',
    health.value?.label,
    `${props.repo.openPrs} pull requests abiertos en el repositorio`,
    `${props.repo.openIssues} issues abiertos`,
    'abrir en GitHub',
  ]
    .filter(Boolean)
    .join(', '),
)

const pushed = computed(() => {
  void now.value

  return relativeTime(props.repo.pushedAt)
})
</script>

<template>
  <div
    v-flash="dashboard.changed.has(repo.id)"
    class="row" :class="$style['repo-row']"
    @click="openExternal(repo.url)"
  >
    <StatusDot :state="health?.state ?? 'idle'" :pulse="health?.pulse" :label="health?.label" />

    <a :href="repo.url" data-row :class="$style.name" :aria-label="label" @click.prevent.stop="openExternal(repo.url)">
      <RepoName :full="repo.nameWithOwner" strong />
      <AppIcon v-if="repo.isPrivate" name="lock" :size="12" class="subtle" label="Privado" />
      <AppIcon v-if="repo.isArchived" name="archive" :size="12" class="subtle" label="Archivado" />
      <span v-if="caption" class="t-caption" :class="[$style.caption, health?.state === 'caution' ? $style['caption--caution'] : 'subtle']" aria-hidden="true">{{ caption }}</span>
    </a>

    <span class="t-body-sm muted" :class="$style.lang">
      <template v-if="repo.language">
        <AppIcon :name="languageIcon(repo.language.name)" :size="14" />
        {{ repo.language.name }}
      </template>
    </span>

    <span
      :class="[$style.metric, { [$style['metric--zero']]: !repo.openPrs }]"
      v-tooltip="`${repo.openPrs} ${repo.openPrs === 1 ? 'pull request abierto' : 'pull requests abiertos'}`"
      aria-hidden="true"
    >
      <AppIcon name="git-pull-request" :size="14" />{{ repo.openPrs }}
    </span>

    <span :class="$style.ci">
      <StatusBadge v-if="ci" :meta="ci" compact />
      <span v-else class="subtle" v-tooltip="'Sin comprobaciones en la rama principal'">—</span>
    </span>

    <span
      :class="[$style.metric, { [$style['metric--zero']]: !repo.openIssues }]"
      v-tooltip="`${repo.openIssues} ${repo.openIssues === 1 ? 'issue abierto' : 'issues abiertos'}`"
      aria-hidden="true"
    >
      <AppIcon name="issue-opened" :size="14" />{{ repo.openIssues }}
    </span>

    <span class="t-body-sm subtle truncate" :class="$style.meta" v-tooltip="absoluteTime(repo.pushedAt)">
      <span v-if="repo.defaultBranch" class="t-mono" :class="$style.branch">{{ repo.defaultBranch }}</span>
      · {{ pushed }}
    </span>

    <button
      v-if="agent.configured"
      :class="$style.ask"
      aria-label="Preguntar a Eve sobre este repositorio"
      v-tooltip="'Preguntar a Eve'"
      @click.stop="agent.askAbout({ kind: 'repo', repo })"
    >
      <AppIcon name="sparkle-fill" :size="14" />
    </button>
    <span v-else aria-hidden="true" />

    <button
      :class="[$style.pin, { [$style['pin--on']]: pinned }]"
      :aria-label="pinned ? 'Desfijar repositorio' : 'Fijar repositorio'"
      :aria-pressed="pinned"
      v-tooltip="pinned ? 'Desfijar' : 'Fijar (filtro Fijados)'"
      @click.stop="settings.togglePin(repo.nameWithOwner)"
    >
      <AppIcon :name="pinned ? 'pin-slash' : 'pin'" :size="14" />
    </button>
  </div>
</template>

<style module>
.repo-row {
  display: grid;
  grid-template-columns: 8px minmax(180px, 2fr) 110px 52px 28px 52px minmax(120px, 1fr) 28px 28px;
}
.repo-row:hover {
  background: var(--color-surface-raised);
}
.repo-row:has(.name:focus-visible) {
  background: var(--color-surface-raised);
}
.name {
  display: flex;
  align-items: center;
  align-self: stretch;
  gap: var(--space-2);
  min-width: 0;
  color: inherit;
  text-decoration: none;
}
.name:focus-visible {
  outline-offset: -2px;
  border-radius: var(--radius-lg);
}
.caption {
  flex-shrink: 0;
  white-space: nowrap;
}
.caption--caution {
  color: var(--color-state-caution);
}
.lang {
  display: flex;
  align-items: center;
  gap: 6px;
  white-space: nowrap;
  overflow: hidden;
}
.metric {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 0 6px;
  color: var(--color-text-muted);
  font-size: var(--type-body-sm-size);
  font-variant-numeric: tabular-nums;
}
.metric--zero {
  color: var(--color-text-subtle);
}
.ci {
  display: inline-flex;
  justify-content: center;
}
.meta {
  text-align: right;
  font-variant-numeric: tabular-nums;
}
.branch {
  font-size: var(--type-caption-size);
}
.pin,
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
.pin--on {
  color: var(--color-text);
}
.pin:hover,
.ask:hover {
  background: var(--color-surface);
  color: var(--color-text);
}
@container content (max-width: 820px) {
  .repo-row {
    grid-template-columns: 8px minmax(140px, 2fr) 52px 28px 52px minmax(96px, 1fr) 28px 28px;
  }
  .lang {
    display: none;
  }
}
@container content (max-width: 600px) {
  .repo-row {
    grid-template-columns: 8px minmax(120px, 1fr) 52px 28px 52px 28px 28px;
  }
  .meta {
    display: none;
  }
}
</style>

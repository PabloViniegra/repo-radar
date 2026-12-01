<script setup lang="ts">
import { computed, ref } from 'vue'
import OctIcon from '@/components/ui/OctIcon.vue'
import RadarPing from '@/components/ui/RadarPing.vue'
import RepoName from './RepoName.vue'
import type { AttentionItem } from '@/domain/attention'
import { absoluteTime, clockTime, relativeTime } from '@/domain/time'
import { useNow } from '@/composables/useNow'
import { openExternal } from '@/platform/tauri'
import { useAgentStore } from '@/stores/agent'

const now = useNow()
const agent = useAgentStore()

const props = withDefaults(defineProps<{ items: AttentionItem[]; limit?: number; staleSince?: string | null }>(), { limit: 6, staleSince: null })
const expanded = ref(false)
const hidden = computed(() => Math.max(0, props.items.length - props.limit))
const visible = computed(() => (expanded.value ? props.items : props.items.slice(0, props.limit)))
const tick = computed(() => now.value)

function hasSubject(item: AttentionItem): boolean {
  return item.detail !== item.repo
}

function label(item: AttentionItem): string {
  return `${item.title}: ${hasSubject(item) ? `${item.detail}, ` : ''}${item.repo}. Abrir en GitHub`
}
</script>

<template>
  <div class="card">
    <div v-if="!visible.length && staleSince" :class="$style.clear">
      <OctIcon name="check-circle" :size="16" class="subtle" />
      <span class="t-title">Nada pendiente a las {{ clockTime(staleSince) }}</span>
      <span class="t-body-sm muted">La última sincronización falló; puede haber cambios sin ver.</span>
    </div>
    <div v-else-if="!visible.length" :class="$style.clear">
      <span :class="$style.ok">
        <OctIcon name="check-circle" :size="16" />
        <RadarPing trigger="clear" />
      </span>
      <span class="t-title">Todo en orden</span>
      <span class="t-body-sm muted">Sin CI fallando, revisiones pendientes, cambios solicitados ni PRs sin actividad.</span>
    </div>
    <div v-else class="list">
      <div v-for="item in visible" :key="item.id" class="row" :class="$style['att-row']">
        <a :href="item.url" data-row :class="$style.link" :aria-label="label(item)" @click.prevent="openExternal(item.url)">
          <OctIcon :name="item.icon" :class="[$style.icon, $style[`c-${item.state}`]]" />
          <RepoName :class="$style.repo" :full="item.repo" strong />
          <span :class="[$style.title, hasSubject(item) && 't-body-sm muted']">{{ item.title }}</span>
          <span v-if="hasSubject(item)" class="truncate t-body-medium" :class="$style.detail" :title="item.detail">{{ item.detail }}</span>
          <span v-if="item.at" class="t-body-sm subtle" :class="$style.time" :title="absoluteTime(item.at)">{{ relativeTime(item.at, tick) }}</span>
        </a>
        <button
          :class="$style.ask"
          aria-label="Preguntar a Eve sobre este elemento"
          title="Preguntar a Eve"
          @click="agent.askAbout({ kind: 'attention', item })"
        >
          <OctIcon name="sparkle-fill" :size="14" />
        </button>
      </div>
      <button v-if="hidden" type="button" class="t-body-sm" :class="$style.more" :aria-expanded="expanded" @click="expanded = !expanded">
        {{ expanded ? 'Ver menos' : `Ver ${hidden} más` }}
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
.att-row:hover {
  background: var(--color-surface-subtle);
}
.att-row:has(.link:focus-visible) {
  background: var(--color-surface-muted);
}
.link {
  display: flex;
  flex: 1;
  align-items: center;
  gap: var(--space-3);
  min-width: 0;
  align-self: stretch;
  color: inherit;
  text-decoration: none;
}
.link:focus-visible {
  outline-offset: -2px;
  border-radius: 0;
}
.repo {
  flex: 0 1 220px;
  min-width: 0;
}
.title {
  flex: 0 1 auto;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.detail {
  flex: 1 1 0;
  min-width: 12ch;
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
.att-row:hover .ask,
.att-row:focus-within .ask,
.ask:focus-visible {
  opacity: 1;
}
.ask:hover {
  background: var(--color-surface-muted);
  color: var(--color-text);
}
@container content (max-width: 640px) {
  .link {
    display: grid;
    grid-template-columns: auto minmax(0, 2fr) minmax(0, 3fr) auto;
    column-gap: var(--space-2);
    row-gap: var(--space-1);
    padding-block: var(--space-2);
  }
  .icon {
    grid-area: 1 / 1;
  }
  .title {
    grid-area: 1 / 2 / 2 / 4;
    white-space: normal;
    overflow-wrap: anywhere;
  }
  .repo {
    grid-area: 2 / 2 / 3 / 5;
    display: flex;
  }
  .repo > span {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .repo > span:last-child {
    flex-shrink: 0;
    max-width: 100%;
  }
  .repo:has(+ .title + .detail) {
    grid-column-end: 3;
  }
  .detail {
    grid-area: 2 / 3 / 3 / 5;
    min-width: 0;
  }
  .time {
    grid-area: 1 / 4;
  }
}
</style>

<script setup lang="ts">
import { computed, ref } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import RadarPing from '@/components/ui/RadarPing.vue'
import RepoName from './RepoName.vue'
import type { AttentionItem } from '@/domain/attention'
import { resolveAttentionPeekTarget, type PeekTarget } from '@/domain/peek'
import { absoluteTime, clockTime, relativeTime } from '@/domain/time'
import { useNow } from '@/composables/useNow'
import { openExternal } from '@/platform/tauri'
import { useDashboard } from '@/queries/useDashboard'
import { useAgentStore } from '@/stores/agent'
import { usePeekStore } from '@/stores/peek'

const now = useNow()
const dashboard = useDashboard()
const agent = useAgentStore()
const peek = usePeekStore()

const props = withDefaults(defineProps<{ items: AttentionItem[]; limit?: number; staleSince?: string | null }>(), { limit: 6, staleSince: null })
const expanded = ref(false)
const hidden = computed(() => Math.max(0, props.items.length - props.limit))
const visible = computed(() => (expanded.value ? props.items : props.items.slice(0, props.limit)))
const tick = computed(() => now.value)

const peekTargets = computed(() => {
  const map = new Map<string, PeekTarget>()

  const data = {
    failingRuns: dashboard.failingRuns,
    prs: [...dashboard.reviewRequested, ...dashboard.myPrs, ...dashboard.assignedPrs],
  }

  for (const item of visible.value) {
    const target = resolveAttentionPeekTarget(item, data)

    if (target) map.set(item.id, target)
  }

  return map
})

function hasSubject(item: AttentionItem): boolean {
  return item.detail !== item.repo
}

function label(item: AttentionItem): string {
  return `${item.title}: ${hasSubject(item) ? `${item.detail}, ` : ''}${item.repo}. Abrir en GitHub`
}

function inspectItem(id: string): void {
  const target = peekTargets.value.get(id)

  if (target) peek.toggle(target)
}
</script>

<template>
  <div class="panel">
    <div v-if="!visible.length && staleSince" :class="$style.clear">
      <AppIcon name="check-circle" :size="16" class="subtle" />
      <span class="t-title">Nada pendiente a las {{ clockTime(staleSince) }}</span>
      <span class="t-body-sm muted">La última sincronización falló; puede haber cambios sin ver.</span>
    </div>
    <div v-else-if="!visible.length" :class="$style.clear">
      <span :class="$style.ok">
        <AppIcon name="check-circle" :size="16" />
        <RadarPing trigger="clear" />
      </span>
      <span class="t-title">Todo en orden</span>
      <span class="t-body-sm muted">Sin CI fallando, revisiones pendientes, cambios solicitados ni PRs sin actividad.</span>
    </div>
    <div v-else class="list">
      <div v-for="item in visible" :key="item.id" class="row" :class="$style['att-row']">
        <a :href="item.url" data-row :class="$style.link" :aria-label="label(item)" @click.prevent="openExternal(item.url)">
          <AppIcon :name="item.icon" :class="[$style.icon, $style[`c-${item.state}`]]" />
          <RepoName :class="$style.repo" :full="item.repo" strong />
          <span :class="[$style.title, hasSubject(item) && 't-body-sm muted']">{{ item.title }}</span>
          <span v-if="hasSubject(item)" class="truncate t-body-medium" :class="$style.detail" :title="item.detail">{{ item.detail }}</span>
          <span v-if="item.at" class="t-body-sm subtle" :class="$style.time" :title="absoluteTime(item.at)">{{ relativeTime(item.at, tick) }}</span>
        </a>
        <button
          v-if="peekTargets.has(item.id)"
          data-peek
          :class="$style.ask"
          :aria-label="peekTargets.get(item.id)?.kind === 'run' ? 'Ir al paso que falló' : 'Inspección rápida de este elemento'"
          :title="peekTargets.get(item.id)?.kind === 'run' ? 'Ir al paso que falló (Espacio)' : 'Inspección rápida (Espacio)'"
          @click="inspectItem(item.id)"
        >
          <AppIcon name="eye" :size="14" />
        </button>
        <button
          :class="$style.ask"
          aria-label="Preguntar a Eve sobre este elemento"
          title="Preguntar a Eve"
          @click="agent.askAbout({ kind: 'attention', item })"
        >
          <AppIcon name="sparkle-fill" :size="14" />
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
  color: var(--color-state-ok);
}
.att-row:hover {
  background: var(--color-surface-raised);
}
.att-row:has(.link:focus-visible) {
  background: var(--color-surface-raised);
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
  border-radius: var(--radius-lg);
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
  background: var(--color-surface-raised);
}
.c-alert {
  color: var(--color-state-alert);
}
.c-caution {
  color: var(--color-state-caution);
}
.c-idle {
  color: var(--color-state-idle);
}
.c-ok {
  color: var(--color-state-ok);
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
.att-row:hover .ask,
.att-row:focus-within .ask,
.ask:focus-visible {
  opacity: 1;
}
.ask:hover {
  background: var(--color-surface);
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

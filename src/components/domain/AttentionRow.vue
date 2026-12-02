<script setup lang="ts">
import AppIcon from '@/components/ui/AppIcon.vue'
import RepoName from './RepoName.vue'
import type { AttentionItem } from '@/domain/attention'
import type { PeekTarget } from '@/domain/peek'
import { absoluteTime, relativeTime } from '@/domain/time'
import { openExternal } from '@/platform/tauri'
import { useAgentStore } from '@/stores/agent'

const props = defineProps<{ item: AttentionItem; tick: number; peekTarget?: PeekTarget }>()
const emit = defineEmits<{ inspect: []; snooze: [] }>()

const agent = useAgentStore()

function hasSubject(): boolean {
  return props.item.detail !== props.item.repo
}

function label(): string {
  return `${props.item.title}: ${hasSubject() ? `${props.item.detail}, ` : ''}${props.item.repo}. Abrir en GitHub`
}
</script>

<template>
  <div class="row" :class="$style['att-row']">
    <a :href="item.url" data-row :class="$style.link" :aria-label="label()" @click.prevent="openExternal(item.url)">
      <AppIcon :name="item.icon" :class="[$style.icon, $style[`c-${item.state}`]]" />
      <RepoName :class="$style.repo" :full="item.repo" strong />
      <span :class="[$style.title, hasSubject() && 't-body-sm muted']">{{ item.title }}</span>
      <span v-if="hasSubject()" class="truncate t-body-medium" :class="$style.detail" :title="item.detail">{{ item.detail }}</span>
      <span v-if="item.at" class="t-body-sm subtle" :class="$style.time" :title="absoluteTime(item.at)">{{ relativeTime(item.at, tick) }}</span>
    </a>
    <button
      v-if="peekTarget"
      data-peek
      :class="$style.ask"
      :aria-label="peekTarget.kind === 'run' ? 'Ir al paso que falló' : 'Inspección rápida de este elemento'"
      :title="peekTarget.kind === 'run' ? 'Ir al paso que falló (Espacio)' : 'Inspección rápida (Espacio)'"
      @click="emit('inspect')"
    >
      <AppIcon name="eye" :size="14" />
    </button>
    <button
      :class="$style.ask"
      aria-label="Posponer hasta que cambie"
      title="Posponer hasta que cambie"
      @click="emit('snooze')"
    >
      <AppIcon name="bell-slash" :size="14" />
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
</template>

<style module>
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

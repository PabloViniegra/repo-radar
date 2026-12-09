<script setup lang="ts">
import AppIcon from '@/components/ui/AppIcon.vue'
import RepoName from './RepoName.vue'
import type { AttentionItem } from '@/domain/attention'
import type { PeekTarget } from '@/domain/peek'
import { absoluteTime, relativeTime } from '@/domain/time'
import { openExternal } from '@/platform/tauri'
import { useAgentStore } from '@/stores/agent'
import { vTooltip } from '@/directives/tooltip'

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
    <a :href="item.url" data-row :class="[$style.link, { [$style['no-subject']]: !hasSubject() }]" :aria-label="label()" @click.prevent="openExternal(item.url)">
      <AppIcon :name="item.icon" :class="[$style.icon, $style[`c-${item.state}`]]" />
      <span class="t-body-sm" :class="[$style.title, $style[`c-${item.state}`]]">{{ item.title }}</span>
      <span v-if="hasSubject()" class="t-body-medium" :class="$style.detail" v-tooltip="item.detail">{{ item.detail }}</span>
      <RepoName :class="$style.repo" :full="item.repo" />
      <span class="t-body-sm subtle" :class="$style.time" v-tooltip="item.at ? absoluteTime(item.at) : undefined">{{ item.at ? relativeTime(item.at, tick) : '' }}</span>
    </a>
    <button
      v-if="peekTarget"
      data-peek
      :class="$style.ask"
      :aria-label="peekTarget.kind === 'run' ? 'Ir al paso que falló' : 'Inspección rápida de este elemento'"
      v-tooltip="peekTarget.kind === 'run' ? 'Ir al paso que falló (Espacio)' : 'Inspección rápida (Espacio)'"
      @click="emit('inspect')"
    >
      <AppIcon name="eye" :size="14" />
    </button>
    <span v-else :class="$style.slot" aria-hidden="true" />
    <button
      :class="$style.ask"
      aria-label="Posponer hasta que cambie"
      v-tooltip="'Posponer hasta que cambie'"
      @click="emit('snooze')"
    >
      <AppIcon name="bell-slash" :size="14" />
    </button>
    <button
      v-if="agent.configured"
      :class="$style.ask"
      aria-label="Preguntar a Eve sobre este elemento"
      v-tooltip="'Preguntar a Eve'"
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
  padding-inline-end: var(--space-2);
  color: inherit;
  text-decoration: none;
}
.link:focus-visible {
  outline-offset: -2px;
  border-radius: var(--radius-lg);
}
.repo {
  flex: 0 1 170px;
  min-width: 0;
  margin-left: auto;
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
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.time {
  flex-shrink: 0;
  min-inline-size: 9ch;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
  text-align: right;
}
.slot {
  flex-shrink: 0;
  width: 28px;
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
}
.ask:hover {
  background: var(--color-surface);
  color: var(--color-text);
}
@container content (max-width: 640px) {
  .link {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto;
    column-gap: var(--space-2);
    row-gap: var(--space-1);
    padding-block: var(--space-2);
  }
  .icon {
    grid-area: 1 / 1;
  }
  .title {
    grid-area: 1 / 2;
    white-space: normal;
    overflow-wrap: anywhere;
  }
  .repo {
    grid-area: 3 / 2 / 4 / 4;
    display: flex;
    margin-left: 0;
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
  .no-subject .repo {
    grid-area: 2 / 2 / 3 / 4;
  }
  .detail {
    grid-area: 2 / 2 / 3 / 4;
    min-width: 0;
    white-space: normal;
    overflow-wrap: anywhere;
  }
  .time {
    grid-area: 1 / 3;
  }
}
</style>

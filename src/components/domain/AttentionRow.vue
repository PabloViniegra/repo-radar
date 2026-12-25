<script setup lang="ts">
import { computed } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import RowIconButton from '@/components/ui/RowIconButton.vue'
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

const hasSubject = computed(() => props.item.detail !== props.item.repo)
const label = computed(() => `${props.item.title}: ${hasSubject.value ? `${props.item.detail}, ` : ''}${props.item.repo}. Abrir en GitHub`)
</script>

<template>
  <div class="row" :class="$style['att-row']">
    <a :href="item.url" data-row :class="[$style.link, { [$style['no-subject']]: !hasSubject }]" :aria-label="label" @click.prevent="openExternal(item.url)">
      <AppIcon :name="item.icon" :class="[$style.icon, $style[`c-${item.state}`]]" />
      <span class="t-body-sm" :class="[$style.title, $style[`c-${item.state}`]]" v-tooltip="item.title">{{ item.title }}</span>
      <span v-if="hasSubject" class="t-body-medium" :class="$style.detail" v-tooltip="item.detail">{{ item.detail }}</span>
      <RepoName :class="$style.repo" :full="item.repo" />
      <span class="t-body-sm subtle" :class="$style.time" v-tooltip="item.at ? absoluteTime(item.at) : undefined">{{ item.at ? relativeTime(item.at, tick) : '' }}</span>
    </a>
    <RowIconButton
      v-if="peekTarget"
      data-peek
      icon="inspect"
      :label="peekTarget.kind === 'run' ? 'Ir al paso que falló' : 'Inspección rápida de este elemento'"
      :hint="peekTarget.kind === 'run' ? 'Ir al paso que falló (Espacio)' : 'Inspección rápida (Espacio)'"
      @click="emit('inspect')"
    />
    <span v-else :class="$style.slot" aria-hidden="true" />
    <RowIconButton icon="bell-slash" label="Posponer hasta que cambie" @click="emit('snooze')" />
    <RowIconButton
      v-if="agent.configured"
      icon="sparkle-fill"
      label="Preguntar a Eve sobre este elemento"
      hint="Preguntar a Eve"
      @click="agent.askAbout({ kind: 'attention', item })"
    />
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
  --repo-track: clamp(170px, calc(50cqi - 250px), 300px);
  flex: 0 0 var(--repo-track);
  min-width: 0;
  margin-left: auto;
}
.no-subject .repo {
  flex: 0 1 auto;
  min-width: var(--repo-track);
}
.title {
  flex: 0 0 clamp(192px, 19cqi, 220px);
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.no-subject .title {
  flex: 1 1 0;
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
@container content (max-width: 820px) {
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

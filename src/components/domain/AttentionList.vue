<script setup lang="ts">
import { computed, nextTick, ref, useTemplateRef, watch } from 'vue'
import AttentionClear from './AttentionClear.vue'
import AttentionRow from './AttentionRow.vue'
import { snoozeKey, type AttentionItem } from '@/domain/attention'
import { resolveAttentionPeekTarget, type PeekTarget } from '@/domain/peek'
import { useNow } from '@/composables/useNow'
import { useDashboard } from '@/queries/useDashboard'
import { useOverviewStore } from '@/stores/overview'
import { usePeekStore } from '@/stores/peek'
import { useSnoozesStore } from '@/stores/snoozes'

const props = withDefaults(defineProps<{ items: AttentionItem[]; limit?: number }>(), { limit: 6 })

const now = useNow()
const dashboard = useDashboard()
const overview = useOverviewStore()
const peek = usePeekStore()
const snoozes = useSnoozesStore()

const root = useTemplateRef<HTMLElement>('root')
const list = useTemplateRef<HTMLElement>('list')
const restore = useTemplateRef<HTMLButtonElement>('restore')
const expanded = ref(false)
const lastSnoozed = ref<AttentionItem | null>(null)
const hidden = computed(() => Math.max(0, props.items.length - props.limit))
const visible = computed(() => (expanded.value ? props.items : props.items.slice(0, props.limit)))
const undoItem = computed(() => (lastSnoozed.value && snoozes.keys.includes(snoozeKey(lastSnoozed.value)) ? lastSnoozed.value : null))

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

// The snoozed row unmounts, so keyboard focus moves to a neighbour instead of falling back to <body>.
async function snooze(item: AttentionItem, index: number): Promise<void> {
  const rows = list.value?.querySelectorAll<HTMLElement>('[data-row]')
  const hadFocus = !!list.value?.contains(document.activeElement)
  const neighbour = rows?.[index + 1] ?? rows?.[index - 1]

  snoozes.snooze(item)
  lastSnoozed.value = item

  if (!hadFocus) return

  await nextTick()

  const target = neighbour ?? restore.value

  target?.focus()
}

async function undoSnooze(item: AttentionItem): Promise<void> {
  snoozes.unsnooze(item)
  lastSnoozed.value = null

  if (props.items.findIndex((i) => i.id === item.id) >= props.limit) expanded.value = true
  await nextTick()

  const target = list.value?.querySelector<HTMLElement>(`[data-attention-id="${CSS.escape(item.id)}"] [data-row]`) ?? restore.value ?? list.value?.querySelector<HTMLElement>('[data-row]')

  target?.focus()
}

async function restoreSnoozed(): Promise<void> {
  const hadFocus = document.activeElement === restore.value

  snoozes.restoreAll()
  lastSnoozed.value = null

  if (!hadFocus) return

  await nextTick()
  list.value?.querySelector<HTMLElement>('[data-row]')?.focus()
}

function inspectItem(id: string): void {
  const target = peekTargets.value.get(id)

  if (target) peek.toggle(target)
}

watch([() => visible.value.length, () => hidden.value > 0, () => dashboard.snoozedCount, expanded, root], () => {
  if (root.value && !expanded.value) overview.rememberAttentionSize(visible.value.length, root.value.offsetHeight)
}, { immediate: true, flush: 'post' })
</script>

<template>
  <div ref="root" class="panel">
    <AttentionClear v-if="!visible.length" />
    <div v-else ref="list" class="list">
      <AttentionRow
        v-for="(item, index) in visible"
        :key="item.id"
        :item="item"
        :tick="now"
        :peek-target="peekTargets.get(item.id)"
        :data-attention-id="item.id"
        @inspect="inspectItem(item.id)"
        @snooze="snooze(item, index)"
      />
      <button v-if="hidden" type="button" class="t-body-sm" :class="$style.more" :aria-expanded="expanded" @click="expanded = !expanded">
        {{ expanded ? 'Ver menos' : `Ver ${hidden} más` }}
      </button>
    </div>
    <div :class="[$style.snoozed, { [$style.idle]: !dashboard.snoozedCount }]">
      <p class="t-body-sm muted" :class="$style.undo" role="status">
        <template v-if="undoItem">
          <span class="truncate">Pospuesto: {{ undoItem.title }} · {{ undoItem.repo }}</span>
          <button type="button" :class="$style['undo-btn']" @click="undoSnooze(undoItem)">Deshacer</button>
        </template>
      </p>
      <button v-if="dashboard.snoozedCount" ref="restore" type="button" class="t-body-sm" :class="$style.more" @click="restoreSnoozed">
        {{ dashboard.snoozedCount === 1 ? 'Restaurar 1 pospuesto' : `Restaurar ${dashboard.snoozedCount} pospuestos` }}
      </button>
    </div>
  </div>
</template>

<style module>
.snoozed {
  display: flex;
  align-items: stretch;
  border-top: 1px solid var(--color-border);
}
.idle {
  border-top: 0;
}
.undo:empty {
  padding: 0;
}
.snoozed .more {
  flex-shrink: 0;
  width: auto;
  border-top: 0;
}
.undo {
  flex: 1;
  display: flex;
  align-items: center;
  gap: var(--space-2);
  min-width: 0;
  padding: var(--space-2) var(--space-3);
}
.undo-btn {
  flex-shrink: 0;
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--color-text);
  font-weight: var(--type-body-medium-weight);
  text-decoration: underline;
  text-underline-offset: 3px;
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
</style>

<script setup lang="ts">
import { computed, nextTick, ref, useTemplateRef, watch } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import RadarPing from '@/components/ui/RadarPing.vue'
import AttentionRow from './AttentionRow.vue'
import type { AttentionItem } from '@/domain/attention'
import { resolveAttentionPeekTarget, type PeekTarget } from '@/domain/peek'
import { clockTime } from '@/domain/time'
import { useNow } from '@/composables/useNow'
import { useDashboard } from '@/queries/useDashboard'
import { useOverviewStore } from '@/stores/overview'
import { usePeekStore } from '@/stores/peek'
import { useSnoozesStore } from '@/stores/snoozes'

const props = withDefaults(defineProps<{ items: AttentionItem[]; limit?: number; staleSince?: string | null }>(), { limit: 6, staleSince: null })

const now = useNow()
const dashboard = useDashboard()
const overview = useOverviewStore()
const peek = usePeekStore()
const snoozes = useSnoozesStore()

const root = useTemplateRef<HTMLElement>('root')
const list = useTemplateRef<HTMLElement>('list')
const restore = useTemplateRef<HTMLButtonElement>('restore')
const expanded = ref(false)
const hidden = computed(() => Math.max(0, props.items.length - props.limit))
const visible = computed(() => (expanded.value ? props.items : props.items.slice(0, props.limit)))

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

  if (!hadFocus) return

  await nextTick()

  const target = neighbour ?? restore.value

  target?.focus()
}

async function restoreSnoozed(): Promise<void> {
  const hadFocus = document.activeElement === restore.value

  snoozes.restoreAll()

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
    <div v-if="!visible.length && staleSince" :class="$style.clear">
      <AppIcon name="check-circle" :size="16" class="subtle" />
      <span class="t-title">Nada pendiente a las {{ clockTime(staleSince) }}</span>
      <span class="t-body-sm muted">La última sincronización falló; puede haber cambios sin ver.</span>
    </div>
    <div v-else-if="!visible.length && dashboard.overviewIncomplete" :class="$style.clear">
      <AppIcon name="alert" :size="16" class="subtle" />
      <span class="t-title">Sin pendientes en los datos disponibles</span>
    </div>
    <div v-else-if="!visible.length && dashboard.snoozedCount" :class="$style.clear">
      <AppIcon name="bell-slash" :size="16" class="subtle" />
      <span class="t-title">Sin pendientes nuevos</span>
      <span class="t-body-sm muted">Lo pospuesto volverá a aparecer cuando cambie.</span>
    </div>
    <div v-else-if="!visible.length" :class="$style.clear">
      <span :class="$style.ok">
        <AppIcon name="check-circle" :size="16" />
        <RadarPing trigger="clear" />
      </span>
      <span class="t-title">Todo en orden</span>
      <span class="t-body-sm muted">Sin CI fallando, revisiones pendientes, cambios solicitados ni PRs sin actividad.</span>
    </div>
    <div v-else ref="list" class="list">
      <AttentionRow
        v-for="(item, index) in visible"
        :key="item.id"
        :item="item"
        :tick="now"
        :peek-target="peekTargets.get(item.id)"
        @inspect="inspectItem(item.id)"
        @snooze="snooze(item, index)"
      />
      <button v-if="hidden" type="button" class="t-body-sm" :class="$style.more" :aria-expanded="expanded" @click="expanded = !expanded">
        {{ expanded ? 'Ver menos' : `Ver ${hidden} más` }}
      </button>
    </div>
    <button v-if="dashboard.snoozedCount" ref="restore" type="button" class="t-body-sm" :class="$style.more" @click="restoreSnoozed">
      {{ dashboard.snoozedCount === 1 ? 'Restaurar 1 pospuesto' : `Restaurar ${dashboard.snoozedCount} pospuestos` }}
    </button>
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

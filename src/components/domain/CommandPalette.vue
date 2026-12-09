<script setup lang="ts">
import { computed, nextTick, ref, useTemplateRef, watch } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import KbdKey from '@/components/ui/KbdKey.vue'
import CommandPaletteModal from './CommandPaletteModal.vue'
import { usePalette } from '@/composables/usePalette'
import { usePaletteCommands, type Command, type CommandGroup } from '@/composables/usePaletteCommands'
import { rankByQuery } from '@/domain/fuzzy'

const EMPTY_QUERY_REPOS = 8
const MAX_RESULTS = 40

const GROUP_LABELS: Record<CommandGroup, string> = {
  Attention: 'Requiere atención',
  Navigation: 'Navegación',
  Repositories: 'Repositorios',
  'Pull requests': 'Pull requests',
  Issues: 'Issues',
  Security: 'Seguridad',
  Actions: 'Acciones',
}

const { open } = usePalette()
const commands = usePaletteCommands()

const query = ref('')
const active = ref(0)
const listEl = useTemplateRef<HTMLElement>('listEl')

const results = computed(() => {
  if (!open.value) return []
  const q = query.value.trim().toLowerCase()

  if (q) return rankByQuery(commands.value.filter((c) => c.group !== 'Attention'), q, MAX_RESULTS)
  const quick = commands.value.filter((c) => c.group === 'Attention' || c.group === 'Navigation' || c.group === 'Actions')
  const repos = commands.value.filter((c) => c.group === 'Repositories' && !c.secondary).slice(0, EMPTY_QUERY_REPOS)

  return [...quick, ...repos]
})

const grouped = computed(() => {
  const groups = new Map<CommandGroup, { cmd: Command; index: number }[]>()
  results.value.forEach((cmd, index) => {
    if (!groups.has(cmd.group)) groups.set(cmd.group, [])
    groups.get(cmd.group)!.push({ cmd, index })
  })

  return [...groups.entries()]
})

watch(query, () => (active.value = 0))

watch(open, (opened) => {
  if (opened) {
    query.value = ''
    active.value = 0
  }
}, { flush: 'sync' })

function execute(cmd: Command | undefined) {
  if (!cmd) return
  open.value = false
  cmd.run()
}

async function move(delta: number) {
  const n = results.value.length

  if (!n) return
  active.value = (active.value + delta + n) % n
  await nextTick()
  listEl.value?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' })
}

function onKey(e: KeyboardEvent) {
  if (e.isComposing) return

  if (e.key === 'ArrowDown') {
    e.preventDefault()
    move(1)
  } else if (e.key === 'ArrowUp') {
    e.preventDefault()
    move(-1)
  } else if (e.key === 'Enter') {
    e.preventDefault()
    execute(results.value[active.value])
  }
}
</script>

<template>
  <CommandPaletteModal v-model="open">
    <div :class="$style['input-row']">
      <AppIcon name="search" class="subtle" />
      <input
        v-model="query"
        :class="$style.input"
        placeholder="Buscar repositorios, pull requests, issues o comandos…"
        role="combobox"
        aria-label="Buscar en la paleta de comandos"
        aria-autocomplete="list"
        aria-expanded="true"
        aria-controls="palette-list"
        :aria-activedescendant="results[active] ? `cmd-${active}` : undefined"
        spellcheck="false"
        autocomplete="off"
        autofocus
        @keydown="onKey"
      />
      <KbdKey aria-hidden="true">Esc</KbdKey>
    </div>

    <p :class="[!results.length ? $style.empty : $style['sr-only'], 't-body-sm', 'muted']" role="status">{{ results.length ? '' : `Sin resultados para «${query}»` }}</p>
    <div id="palette-list" ref="listEl" :class="$style.results" role="listbox" aria-label="Resultados">
      <div v-for="[group, entries] in grouped" :key="group" :class="$style.group" role="group" :aria-label="GROUP_LABELS[group]">
        <p class="t-caption subtle" :class="$style['group-title']" aria-hidden="true">{{ GROUP_LABELS[group] }}</p>
        <div
          v-for="{ cmd, index } in entries"
          :id="`cmd-${index}`"
          :key="cmd.id"
          :class="$style.item"
          role="option"
          :aria-selected="index === active"
          @mousemove="active = index"
          @click="execute(cmd)"
        >
          <AppIcon :name="cmd.icon" :class="{ subtle: !cmd.state }" :style="cmd.state && { color: `var(--color-state-${cmd.state})` }" />
          <span class="truncate" :class="$style.label">{{ cmd.label }}</span>
          <span v-if="cmd.hint" class="t-body-sm subtle truncate" :class="$style.hint">{{ cmd.hint }}</span>
        </div>
      </div>
    </div>

    <div class="t-caption subtle" :class="$style.footer">
      <span><KbdKey>↑</KbdKey> <KbdKey>↓</KbdKey> mover</span>
      <span><KbdKey>↵</KbdKey> abrir</span>
    </div>
  </CommandPaletteModal>
</template>

<style module>
.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}
.input-row {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  gap: var(--space-3);
  height: 52px;
  padding: 0 var(--space-4);
  border-bottom: 1px solid var(--color-border);
}
.input {
  flex: 1;
  min-width: 0;
  border: 0;
  background: transparent;
  font-size: var(--type-body-size);
  user-select: text;
}
.input::placeholder {
  color: var(--color-text-subtle);
}
.results {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: var(--space-2);
}
.group + .group {
  margin-top: var(--space-2);
}
.group-title {
  padding: var(--space-2) var(--space-2) var(--space-1);
}
.item {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  height: 36px;
  padding: 0 var(--space-2);
  border-radius: var(--radius-md);
}
.item[aria-selected='true'] {
  background: var(--color-surface-raised);
}
.label {
  flex: 1;
}
.hint {
  max-width: 45%;
}
.empty {
  padding: var(--space-6);
  text-align: center;
}
.footer {
  flex-shrink: 0;
  display: flex;
  gap: var(--space-4);
  padding: var(--space-2) var(--space-4);
  border-top: 1px solid var(--color-border);
}
</style>

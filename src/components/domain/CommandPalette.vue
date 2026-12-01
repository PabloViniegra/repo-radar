<script setup lang="ts">
import { computed, nextTick, ref, useTemplateRef, watch } from 'vue'
import OctIcon from '@/components/ui/OctIcon.vue'
import KbdKey from '@/components/ui/KbdKey.vue'
import { usePalette } from '@/composables/usePalette'
import { usePaletteCommands, type Command, type CommandGroup } from '@/composables/usePaletteCommands'
import { rankByQuery } from '@/domain/fuzzy'
import { dialogIn, fadeOut, transitionHooks } from '@/animations'

const EMPTY_QUERY_REPOS = 8
const MAX_RESULTS = 40
const paletteTransition = transitionHooks(dialogIn, fadeOut)

const GROUP_LABELS: Record<CommandGroup, string> = {
  Navigation: 'Navegación',
  Repositories: 'Repositorios',
  'Pull requests': 'Pull requests',
  Issues: 'Issues',
  Actions: 'Acciones',
}

const palette = usePalette()
const commands = usePaletteCommands()

const query = ref('')
const active = ref(0)
const input = useTemplateRef<HTMLInputElement>('input')
const listEl = useTemplateRef<HTMLElement>('listEl')

const results = computed(() => {
  const q = query.value.trim().toLowerCase()

  if (q) return rankByQuery(commands.value, q, MAX_RESULTS)
  const quick = commands.value.filter((c) => c.group === 'Navigation' || c.group === 'Actions')
  const repos = commands.value.filter((c) => c.group === 'Repositories').slice(0, EMPTY_QUERY_REPOS)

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

let returnFocus: HTMLElement | null = null

watch(palette.open, async (open) => {
  if (open) {
    returnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null
    query.value = ''
    active.value = 0
    await nextTick()
    input.value?.focus()
  } else {
    returnFocus?.focus()
    returnFocus = null
  }
})

function execute(cmd: Command | undefined) {
  if (!cmd) return
  palette.hide()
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
  if (e.key === 'ArrowDown') {
    e.preventDefault()
    move(1)
  } else if (e.key === 'ArrowUp') {
    e.preventDefault()
    move(-1)
  } else if (e.key === 'Enter') {
    e.preventDefault()
    execute(results.value[active.value])
  } else if (e.key === 'Escape') {
    e.preventDefault()
    palette.hide()
  } else if (e.key === 'Tab') {
    // The input is the dialog's only focusable element; keep focus inside the modal.
    e.preventDefault()
  }
}
</script>

<template>
  <Teleport to="body">
    <Transition v-bind="paletteTransition">
      <div v-if="palette.open.value" :class="$style.backdrop" @mousedown.self.prevent="palette.hide()">
        <div :class="$style.palette" role="dialog" aria-modal="true" aria-label="Paleta de comandos">
          <div :class="$style['input-row']">
            <OctIcon name="search" class="subtle" />
            <input
              ref="input"
              v-model="query"
              :class="$style.input"
              placeholder="Buscar repositorios, pull requests, issues o comandos…"
              role="combobox"
              aria-expanded="true"
              aria-controls="palette-list"
              :aria-activedescendant="results[active] ? `cmd-${active}` : undefined"
              spellcheck="false"
              autocomplete="off"
              @keydown="onKey"
            />
            <KbdKey>Esc</KbdKey>
          </div>

          <div id="palette-list" ref="listEl" :class="$style.results" role="listbox">
            <p v-if="!results.length" class="t-body-sm muted" :class="$style.empty">Sin resultados para «{{ query }}»</p>
            <div v-for="[group, entries] in grouped" :key="group" :class="$style.group">
              <p class="t-label-caps subtle" :class="$style['group-title']">{{ GROUP_LABELS[group] }}</p>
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
                <OctIcon :name="cmd.icon" :class="{ subtle: !cmd.state }" :style="cmd.state && { color: `var(--color-state-${cmd.state})` }" />
                <span class="truncate" :class="$style.label">{{ cmd.label }}</span>
                <span v-if="cmd.hint" class="t-body-sm subtle truncate" :class="$style.hint">{{ cmd.hint }}</span>
              </div>
            </div>
          </div>

          <div class="t-caption subtle" :class="$style.footer">
            <span><KbdKey>↑</KbdKey> <KbdKey>↓</KbdKey> mover</span>
            <span><KbdKey>↵</KbdKey> abrir</span>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style module>
.backdrop {
  position: fixed;
  inset: 0;
  z-index: 100;
  display: flex;
  justify-content: center;
  padding-top: 12vh;
  background: var(--backdrop);
  backdrop-filter: blur(4px);
}
.palette {
  display: flex;
  flex-direction: column;
  width: 640px;
  max-width: calc(100vw - 48px);
  max-height: 60vh;
  border: 1px solid var(--color-border-strong);
  border-radius: var(--radius-xl);
  background: var(--color-surface);
  box-shadow: var(--shadow-modal);
  overflow: hidden;
}
.input-row {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  height: 52px;
  padding: 0 var(--space-4);
  border-bottom: 1px solid var(--color-border);
}
.input {
  flex: 1;
  border: 0;
  outline: 0;
  background: transparent;
  font-size: var(--type-body-size);
  user-select: text;
}
.input::placeholder {
  color: var(--color-text-subtle);
}
.results {
  flex: 1;
  overflow-y: auto;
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
  background: var(--color-surface-muted);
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
  display: flex;
  gap: var(--space-4);
  padding: var(--space-2) var(--space-4);
  border-top: 1px solid var(--color-border);
}
</style>

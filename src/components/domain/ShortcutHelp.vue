<script setup lang="ts">
import { nextTick, useTemplateRef, watch } from 'vue'
import AppButton from '@/components/ui/AppButton.vue'
import KbdKey from '@/components/ui/KbdKey.vue'
import { useShortcutHelp } from '@/composables/useShortcutHelp'
import { shortcutGroups } from '@/domain/shortcuts'
import { isMac } from '@/platform/tauri'
import { dialogIn, fadeOut, transitionHooks } from '@/animations'
import { useSettingsStore } from '@/stores/settings'

const help = useShortcutHelp()
const settings = useSettingsStore()
const groups = shortcutGroups(isMac ? '⌘' : 'Ctrl')
const transition = transitionHooks(dialogIn, fadeOut)
const dialog = useTemplateRef<HTMLElement>('dialog')

let returnFocus: HTMLElement | null = null

function onKey(e: KeyboardEvent) {
  if (e.key === 'Escape' || (e.key === '?' && settings.characterShortcuts)) {
    e.preventDefault()
    help.hide()
  } else if (e.key === 'Tab') {
    // The close button is the dialog's only focusable element; keep focus inside the modal.
    e.preventDefault()
  }
}

watch(help.open, async (open) => {
  if (open) {
    returnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null
    await nextTick()
    dialog.value?.querySelector('button')?.focus()
  } else {
    returnFocus?.focus()
    returnFocus = null
  }
})
</script>

<template>
  <Teleport to="body">
    <Transition v-bind="transition">
      <div v-if="help.open.value" :class="$style.backdrop" @mousedown.self.prevent="help.hide()">
        <div ref="dialog" :class="$style.dialog" role="dialog" tabindex="-1" aria-modal="true" aria-labelledby="shortcut-help-title" @keydown="onKey">
          <header :class="$style.header">
            <h2 id="shortcut-help-title" class="t-title">Atajos de teclado</h2>
            <AppButton variant="ghost" size="sm" icon="x" label="Cerrar" icon-only @click="help.hide()" />
          </header>
          <p v-if="!settings.characterShortcuts" class="t-body-sm muted" :class="$style['group-title']">Los atajos sin modificador están desactivados en Ajustes.</p>
          <section v-for="g in groups" :key="g.title" :class="$style.group">
            <h3 class="t-label-caps subtle" :class="$style['group-title']">{{ g.title }}</h3>
            <dl :class="$style.list">
              <div v-for="s in g.shortcuts" :key="s.label" :class="$style.item">
                <dt :class="$style.keys">
                  <KbdKey v-for="k in s.keys" :key="k">{{ k }}</KbdKey>
                </dt>
                <dd class="t-body-sm">{{ s.label }}</dd>
              </div>
            </dl>
          </section>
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
.dialog {
  align-self: flex-start;
  width: 440px;
  max-width: calc(100vw - 48px);
  max-height: 70vh;
  overflow-y: auto;
  border: 1px solid var(--color-border-strong);
  border-radius: var(--radius-xl);
  background: var(--color-surface);
  box-shadow: var(--shadow-modal);
  outline: 0;
}
.header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--space-3) var(--space-3) var(--space-3) var(--space-4);
  border-bottom: 1px solid var(--color-border);
}
.group {
  padding: var(--space-2) 0;
}
.group + .group {
  border-top: 1px solid var(--color-border);
}
.group-title {
  margin: 0;
  padding: var(--space-1) var(--space-4);
}
.list {
  margin: 0;
}
.item {
  display: grid;
  grid-template-columns: 96px 1fr;
  align-items: center;
  gap: var(--space-3);
  padding: var(--space-1) var(--space-4);
}
.item dd {
  margin: 0;
}
.keys {
  display: inline-flex;
  gap: var(--space-1);
}
</style>

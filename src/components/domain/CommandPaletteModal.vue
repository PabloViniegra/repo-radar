<script setup lang="ts">
import { nextTick, onBeforeUnmount, useTemplateRef, watch } from 'vue'

const open = defineModel<boolean>({ required: true })

const native = window.HTMLDialogElement?.prototype.showModal instanceof Function
const surface = useTemplateRef<HTMLElement>('surface')
let previousFocus: HTMLElement | null = null
let background: HTMLElement | null = null
let previousAriaHidden: string | null = null

function keepFocus(event: FocusEvent) {
  if (event.target instanceof Node && !surface.value?.contains(event.target)) {
    surface.value?.querySelector('input')?.focus()
  }
}

async function openFallback() {
  previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null
  await nextTick()

  if (!open.value || !surface.value) return
  surface.value.querySelector('input')?.focus()
  background = document.getElementById('app')
  previousAriaHidden = background?.getAttribute('aria-hidden') ?? null
  background?.setAttribute('aria-hidden', 'true')
  document.addEventListener('focusin', keepFocus)
}

function closeFallback() {
  document.removeEventListener('focusin', keepFocus)

  if (previousAriaHidden === null) background?.removeAttribute('aria-hidden')
  else background?.setAttribute('aria-hidden', previousAriaHidden)
  background = null
  previousFocus?.focus()
  previousFocus = null
}

function onKeydown(event: KeyboardEvent) {
  if (native || event.defaultPrevented || event.isComposing) return

  if (event.key === 'Escape' || event.key === 'Tab') {
    event.preventDefault()

    if (event.key === 'Escape') open.value = false
  }
}

function onNativeClose() {
  if (native && surface.value instanceof HTMLDialogElement && !surface.value.open) open.value = false
}

watch(open, (opened) => {
  const el = surface.value

  if (native && el instanceof HTMLDialogElement) {
    if (opened) el.showModal()
    else if (el.open) el.close()

    return
  }

  if (opened) void openFallback()
  else closeFallback()
}, { flush: 'sync' })

onBeforeUnmount(() => {
  if (!native) closeFallback()
})
</script>

<template>
  <Teleport to="body">
    <div v-show="native || open" :class="!native && $style.backdrop" @mousedown.self.prevent="open = false">
      <component
        :is="native ? 'dialog' : 'div'"
        ref="surface"
        :class="[$style.surface, !native && $style.fallback]"
        :role="native ? undefined : 'dialog'"
        :aria-modal="native ? undefined : 'true'"
        aria-label="Paleta de comandos"
        @close="onNativeClose"
        @keydown="onKeydown"
        @mousedown.self.prevent="native && (open = false)"
      >
        <slot />
      </component>
    </div>
  </Teleport>
</template>

<style module>
.surface::backdrop {
  background: var(--backdrop);
  backdrop-filter: blur(4px);
  overflow: hidden;
  overscroll-behavior: contain;
}
.backdrop {
  position: fixed;
  z-index: 100;
  inset: 0;
  display: flex;
  align-items: flex-start;
  justify-content: center;
  padding-top: 12vh;
  background: var(--backdrop);
  -webkit-backdrop-filter: blur(4px);
  backdrop-filter: blur(4px);
  overflow: hidden;
  overscroll-behavior: contain;
}
.surface {
  inset: 12vh 0 auto;
  margin: 0 auto;
  padding: 0;
  flex-direction: column;
  width: 640px;
  max-width: calc(100vw - 48px);
  max-height: 60vh;
  border: 1px solid var(--color-border-strong);
  border-radius: var(--radius-xl);
  background: var(--color-surface);
  color: var(--color-text);
  box-shadow: var(--shadow-modal);
  overflow: hidden;
  overscroll-behavior: contain;
}
.surface[open],
.fallback {
  display: flex;
}
</style>

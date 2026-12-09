<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, useTemplateRef, watch } from 'vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import RepoName from './RepoName.vue'
import QuickPeekPr from './QuickPeekPr.vue'
import QuickPeekRun from './QuickPeekRun.vue'
import { useFocusReturn } from '@/composables/useFocusReturn'
import { usePalette } from '@/composables/usePalette'
import { useShortcutHelp } from '@/composables/useShortcutHelp'
import { useAgentStore } from '@/stores/agent'
import { usePeekStore } from '@/stores/peek'

const peek = usePeekStore()
const agent = useAgentStore()
const palette = usePalette()
const help = useShortcutHelp()
const drawerEl = useTemplateRef<HTMLElement>('drawerEl')
const titleEl = useTemplateRef<HTMLElement>('titleEl')

useFocusReturn(() => peek.target, drawerEl)

watch(() => peek.target, (target) => {
  if (!target || (target.kind === 'run' && target.focusFailure)) return

  titleEl.value?.focus({ preventScroll: true })
}, { flush: 'post' })

const header = computed(() => {
  const current = peek.target

  if (!current) return null

  if (current.kind === 'pr') {
    return {
      repo: current.pr.repo,
      title: current.pr.title,
      badge: `#${current.pr.number}`,
      icon: 'git-pull-request' as const,
    }
  }

  return {
    repo: current.run.repo,
    title: current.run.name,
    badge: `#${current.run.runNumber}`,
    icon: 'play' as const,
  }
})

watch(
  () => peek.open,
  (isOpen) => {
    if (isOpen && agent.open) agent.hide()
  },
)

watch(
  () => agent.open,
  (isOpen) => {
    if (isOpen && peek.open) peek.close()
  },
)

function onKeydown(e: KeyboardEvent): void {
  if (e.defaultPrevented || palette.open.value || help.open.value) return

  if (e.key === 'Escape' && peek.open) {
    e.preventDefault()
    peek.close()
  }
}

onMounted(() => window.addEventListener('keydown', onKeydown))

onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown))
</script>

<template>
  <aside v-if="peek.target && header" ref="drawerEl" :class="$style.drawer" aria-label="Inspección rápida">
    <header :class="$style.header">
      <div :class="$style.heading">
        <div :class="$style['repo-line']">
          <AppIcon :name="header.icon" :size="14" class="muted" />
          <RepoName :full="header.repo" />
          <span class="subtle t-mono" :class="$style.num">{{ header.badge }}</span>
        </div>
        <h2 ref="titleEl" class="t-title" :class="$style.title" tabindex="-1">{{ header.title }}</h2>
      </div>
      <AppButton variant="ghost" size="sm" icon="x" icon-only label="Cerrar inspección rápida" @click="peek.close()" />
    </header>

    <div :class="$style.body" role="region" tabindex="0" aria-label="Detalle">
      <QuickPeekPr v-if="peek.target.kind === 'pr'" :key="peek.target.pr.id" :pr="peek.target.pr" />
      <QuickPeekRun v-else :key="`${peek.target.run.id}:${peek.target.focusFailure ?? false}`" :run="peek.target.run" :focus-failure="peek.target.focusFailure" />
    </div>
  </aside>
</template>

<style module>
.drawer {
  width: 400px;
  max-width: 45vw;
  min-width: 320px;
  flex-shrink: 0;
  height: 100%;
  border-left: 1px solid var(--color-border);
  background: var(--color-surface);
  display: flex;
  flex-direction: column;
}
/* Below this width a docked drawer would squeeze the list to a few hundred pixels, so it floats over it instead. */
@media (max-width: 1180px) {
  .drawer {
    position: absolute;
    inset-block: 0;
    right: 0;
    z-index: 1;
    border-left: 0;
    box-shadow: var(--shadow-popover);
  }
}
.header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-2);
  padding: var(--space-3) var(--space-4);
  border-bottom: 1px solid var(--color-border);
}
.heading {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
  flex: 1;
}
.title {
  overflow-wrap: anywhere;
}
/* Focus lands here programmatically so screen readers start at the title; it is not a control. */
.title:focus,
.title:focus-visible {
  outline: none;
}
.repo-line {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  min-width: 0;
}
.num {
  font-size: var(--type-caption-size);
}
.body {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: var(--space-4);
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}
</style>

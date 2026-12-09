<script setup lang="ts">
import { computed, useTemplateRef } from 'vue'
import { RouterView } from 'vue-router'
import TitleBar from '@/components/domain/TitleBar.vue'
import SideNav from '@/components/domain/SideNav.vue'
import AgentDrawer from '@/components/domain/AgentDrawer.vue'
import QuickPeekDrawer from '@/components/domain/QuickPeekDrawer.vue'
import CommandPalette from '@/components/domain/CommandPalette.vue'
import ShortcutHelp from '@/components/domain/ShortcutHelp.vue'
import EveOnboardingDialog from '@/components/domain/EveOnboardingDialog.vue'
import SessionScope from '@/components/domain/SessionScope.vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import TooltipLayer from '@/components/ui/TooltipLayer.vue'
import AuthView from '@/views/AuthView.vue'
import { useAuthStore } from '@/stores/auth'
import { provideDashboard } from '@/queries/useDashboard'
import { useTrayStatus } from '@/composables/useTrayStatus'
import { clockTime } from '@/domain/time'
import { activeTooltip, TOOLTIP_ID } from '@/directives/tooltip'

const auth = useAuthStore()
const dashboard = provideDashboard()
const main = useTemplateRef<HTMLElement>('main')

useTrayStatus(dashboard)

void auth.init()

const offline = computed(() => dashboard.snapshotError?.kind === 'offline')
</script>

<template>
  <div :class="$style.app">
    <a v-if="auth.status === 'signed-in'" href="#contenido-principal" :class="$style.skip" @click.prevent="main?.focus()">Saltar al contenido principal</a>
    <TitleBar />

    <div v-if="auth.status === 'loading'" :class="$style.boot" />

    <AuthView v-else-if="auth.status === 'signed-out'" :class="$style.body" />

    <SessionScope v-else>
      <div v-if="offline" class="t-body-sm" :class="$style.offline">
        <AppIcon name="cloud-offline" :size="14" />
        {{ dashboard.lastSyncedAt ? `Sin conexión. Mostrando datos de las ${clockTime(dashboard.lastSyncedAt)}` : 'Sin conexión.' }}
      </div>
      <div :class="[$style.body, $style.shell]">
        <SideNav />
        <main id="contenido-principal" ref="main" :class="$style.content" tabindex="-1">
          <RouterView v-slot="{ Component }">
            <component :is="Component" />
          </RouterView>
        </main>
        <QuickPeekDrawer />
        <AgentDrawer />
      </div>
      <CommandPalette />
      <ShortcutHelp />
      <EveOnboardingDialog />
    </SessionScope>
    <TooltipLayer :id="TOOLTIP_ID" :tip="activeTooltip" />
  </div>
</template>

<style module>
.app {
  display: flex;
  flex-direction: column;
  height: 100vh;
}
.skip {
  position: fixed;
  z-index: 1;
  top: var(--space-2);
  left: var(--space-2);
  padding: var(--space-2) var(--space-3);
  border-radius: var(--radius-md);
  background: var(--color-surface);
  color: var(--color-text);
}
.skip:not(:focus) {
  clip-path: inset(50%);
}
.body {
  flex: 1;
  min-height: 0;
}
.boot {
  flex: 1;
}
.shell {
  position: relative;
  display: flex;
}
.content {
  flex: 1;
  min-width: 0;
  overflow-y: auto;
  scrollbar-gutter: stable;
  container: content / inline-size;
}
/* Programmatic skip-link target, not an interactive control; avoid a focus frame on click + shortcut. */
.content:focus,
.content:focus-visible {
  outline: 0;
}
/* DESIGN.md › Data states: an in-flow band, so it never covers the rows it describes; announced from TitleBar. */
.offline {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  gap: var(--space-2);
  min-block-size: var(--space-8);
  padding: 0 var(--space-4);
  background: var(--color-state-caution-container);
  color: var(--color-state-caution);
}
</style>

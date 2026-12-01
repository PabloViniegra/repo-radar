<script setup lang="ts">
import { computed } from 'vue'
import OctIcon from '@/components/ui/OctIcon.vue'
import KbdKey from '@/components/ui/KbdKey.vue'
import StatusDot from '@/components/ui/StatusDot.vue'
import UserAvatar from '@/components/ui/UserAvatar.vue'
import RadarPing from '@/components/ui/RadarPing.vue'
import SyncIndicator from './SyncIndicator.vue'
import appIcon from '@/assets/app-icon.png'
import { appWindow, isMac } from '@/platform/tauri'
import { usePalette } from '@/composables/usePalette'
import { useAgentStore } from '@/stores/agent'
import { useAuthStore } from '@/stores/auth'
import { useDashboard } from '@/queries/useDashboard'
import { useSettingsStore } from '@/stores/settings'

const auth = useAuthStore()
const agent = useAgentStore()
const dashboard = useDashboard()
const settings = useSettingsStore()
const palette = usePalette()

const signedIn = computed(() => auth.status === 'signed-in')
const themeIcon = computed(() => (settings.resolvedTheme === 'dark' ? 'moon' : 'sun'))

function cycleTheme() {
  settings.theme = settings.resolvedTheme === 'dark' ? 'light' : 'dark'
}
</script>

<template>
  <header :class="[$style.titlebar, { [$style['titlebar--mac']]: isMac }]" data-tauri-drag-region>
    <div :class="$style.brand" data-tauri-drag-region>
      <span :class="[$style['brand-mark'], { [$style['brand-mark--error']]: dashboard.error }]" aria-hidden="true">
        <img :src="appIcon" alt="" :class="$style['brand-icon']" />
        <RadarPing :trigger="dashboard.error ? null : dashboard.lastSyncedAt" />
      </span>
      <span class="t-title" data-tauri-drag-region>Repo Radar</span>
    </div>

    <button v-if="signedIn" :class="$style.search" @click="palette.show()">
      <OctIcon name="search" />
      <span class="truncate" :class="$style['search-label']">Buscar repositorios, pull requests, issues…</span>
      <KbdKey>{{ isMac ? '⌘' : 'Ctrl' }} K</KbdKey>
    </button>
    <div v-else class="search-spacer" data-tauri-drag-region />

    <div :class="$style.actions">
      <SyncIndicator v-if="signedIn" />
      <button
        v-if="signedIn"
        :class="[$style['icon-btn'], $style['agent-btn'], { [$style['icon-btn--active']]: agent.open }]"
        :aria-pressed="agent.open"
        :aria-label="agent.open ? 'Cerrar agente Eve' : 'Abrir agente Eve'"
        :title="`Agente Eve (${isMac ? '⌘J' : 'Ctrl+J'})`"
        @click="agent.toggle()"
      >
        <OctIcon name="sparkle-fill" />
        <StatusDot v-if="agent.busy" state="pending" pulse :class="$style['agent-dot']" />
      </button>
      <button :class="$style['icon-btn']" :aria-label="`Cambiar a tema ${settings.resolvedTheme === 'dark' ? 'claro' : 'oscuro'}`" :title="'Cambiar tema'" @click="cycleTheme">
        <OctIcon :name="themeIcon" />
      </button>
      <UserAvatar v-if="dashboard.viewer" :src="dashboard.viewer.avatarUrl" :login="dashboard.viewer.login" :size="22" />

      <div v-if="!isMac" :class="$style['window-controls']">
        <button :class="$style.wc" aria-label="Minimizar" @click="appWindow.minimize()">
          <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true"><path d="M0 5h10" stroke="currentColor" /></svg>
        </button>
        <button :class="$style.wc" aria-label="Maximizar" @click="appWindow.toggleMaximize()">
          <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true"><rect x="0.5" y="0.5" width="9" height="9" fill="none" stroke="currentColor" /></svg>
        </button>
        <button :class="[$style.wc, $style['wc--close']]" aria-label="Cerrar" @click="appWindow.close()">
          <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true"><path d="M0 0l10 10M10 0L0 10" stroke="currentColor" /></svg>
        </button>
      </div>
    </div>
  </header>
</template>

<style module>
.titlebar {
  display: grid;
  grid-template-columns: minmax(max-content, 1fr) minmax(200px, 520px) minmax(max-content, 1fr);
  align-items: center;
  gap: var(--space-4);
  height: var(--size-titlebar);
  padding-left: var(--space-4);
  border-bottom: 1px solid var(--color-border);
  background: var(--color-background);
  color: var(--color-text-muted);
}
/* leave room for native traffic lights (titleBarStyle: Overlay) */
.titlebar--mac {
  padding-left: 84px;
  padding-right: var(--space-3);
}
.brand {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  color: var(--color-text);
}
.brand-mark {
  position: relative;
  display: flex;
  width: 20px;
  height: 20px;
  border-radius: var(--radius-sm);
  color: var(--color-text);
}
.brand-mark--error {
  color: var(--color-state-closed);
  box-shadow: 0 0 0 1.5px var(--color-state-closed);
}
.brand-icon {
  width: 100%;
  height: 100%;
}
.search {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  height: 30px;
  padding: 0 var(--space-2);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-surface-subtle);
  color: var(--color-text-subtle);
  font-size: var(--type-body-sm-size);
  text-align: left;
  transition: border-color var(--motion-fast) var(--motion-ease-out);
}
.search:hover {
  border-color: var(--color-border-strong);
}
.search-label {
  flex: 1;
}
.actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: var(--space-2);
  height: 100%;
}
.icon-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border: 0;
  border-radius: var(--radius-md);
  background: transparent;
  color: var(--color-text-subtle);
}
.icon-btn:hover {
  background: var(--color-surface-subtle);
  color: var(--color-text);
}
.icon-btn--active {
  background: var(--color-surface-muted);
  color: var(--color-text);
}
.agent-btn {
  position: relative;
}
.agent-dot {
  position: absolute;
  top: 2px;
  right: 2px;
}
.window-controls {
  display: flex;
  height: 100%;
  margin-left: var(--space-2);
}
.wc {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 46px;
  height: 100%;
  border: 0;
  background: transparent;
  color: var(--color-text-muted);
}
.wc:hover {
  background: var(--color-surface-subtle);
  color: var(--color-text);
}
.wc--close:hover {
  background: var(--color-state-closed);
  color: var(--color-on-danger);
}
</style>

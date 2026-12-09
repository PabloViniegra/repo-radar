<script setup lang="ts">
import { computed } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import KbdKey from '@/components/ui/KbdKey.vue'
import StatusDot from '@/components/ui/StatusDot.vue'
import UserAvatar from '@/components/ui/UserAvatar.vue'
import UpdateButton from '@/components/domain/UpdateButton.vue'
import appIcon from '@/assets/app-icon.png'
import { appWindow, isMac } from '@/platform/tauri'
import { usePalette } from '@/composables/usePalette'
import { useAgentStore } from '@/stores/agent'
import { useAuthStore } from '@/stores/auth'
import { useDashboard } from '@/queries/useDashboard'
import { useSettingsStore } from '@/stores/settings'
import { useSyncStatus } from '@/composables/useSyncStatus'
import { vTooltip } from '@/directives/tooltip'
import { nextTheme, themeLabel } from '@/domain/settings'

const auth = useAuthStore()
const agent = useAgentStore()
const dashboard = useDashboard()
const settings = useSettingsStore()
const palette = usePalette()
const { failed: syncFailed, offline: syncOffline, text: syncText, tooltip: syncTooltip, announcement: syncAnnouncement } = useSyncStatus()

const signedIn = computed(() => auth.status === 'signed-in')
const themeIcon = computed(() => (settings.resolvedTheme === 'dark' ? 'moon' : 'sun'))

const upcomingTheme = computed(() => nextTheme(settings.resolvedTheme, settings.systemDark))
const themeHint = computed(() => `${themeLabel(settings.theme, settings.resolvedTheme)}. Pulsa para cambiar a ${themeLabel(upcomingTheme.value, settings.resolvedTheme === 'dark' ? 'light' : 'dark').toLowerCase()}`)

function cycleTheme() {
  settings.theme = upcomingTheme.value
}
</script>

<template>
  <header :class="[$style.titlebar, { [$style['titlebar--mac']]: isMac }]" data-tauri-drag-region>
    <div :class="$style.brand" data-tauri-drag-region>
      <img :src="appIcon" alt="" aria-hidden="true" :class="$style['brand-icon']" />
      <span class="t-title" data-tauri-drag-region>Repo Radar</span>
      <span v-if="signedIn && dashboard.viewer" class="t-title muted truncate" :class="$style.account" data-tauri-drag-region>{{ dashboard.viewer.login }}</span>
    </div>

    <button v-if="signedIn" :class="$style.search" @click="palette.show()">
      <AppIcon name="search" />
      <span class="truncate" :class="$style['search-label']">Buscar repositorios, pull requests, issues…</span>
      <KbdKey>{{ isMac ? '⌘' : 'Ctrl' }} K</KbdKey>
    </button>
    <div v-else class="search-spacer" data-tauri-drag-region />

    <div :class="$style.actions">
      <UpdateButton />
      <span v-if="signedIn" :class="$style['sr-only']" role="status">{{ syncAnnouncement }}</span>
      <span v-if="signedIn" class="t-mono" :class="[$style.synced, { [$style['synced--error']]: syncFailed && !syncOffline, [$style['synced--caution']]: syncOffline }]" v-tooltip="syncTooltip">{{ syncText }}</span>
      <button
        v-if="signedIn"
        :class="[$style['icon-btn'], $style['agent-btn'], { [$style['icon-btn--active']]: agent.open }]"
        :aria-pressed="agent.open"
        :aria-label="agent.open ? 'Cerrar agente Eve' : 'Abrir agente Eve'"
        v-tooltip="`Agente Eve (${isMac ? '⌘J' : 'Ctrl+J'})`"
        @click="agent.toggle()"
      >
        <AppIcon name="sparkle-fill" />
        <StatusDot v-if="agent.busy" state="caution" pulse :class="$style['agent-dot']" />
      </button>
      <button :class="$style['icon-btn']" :aria-label="themeHint" v-tooltip="themeHint" @click="cycleTheme">
        <AppIcon :name="themeIcon" />
      </button>
      <UserAvatar v-if="signedIn && dashboard.viewer" :src="dashboard.viewer.avatarUrl" :login="dashboard.viewer.login" :size="22" />
      <span v-else-if="signedIn" :class="$style['avatar-slot']" aria-hidden="true" />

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
.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}
.titlebar {
  display: grid;
  grid-template-columns: minmax(max-content, 1fr) minmax(200px, 520px) minmax(max-content, 1fr);
  align-items: center;
  gap: var(--space-4);
  height: var(--size-titlebar);
  padding-left: var(--space-4);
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
  min-width: 0;
  align-items: center;
  gap: var(--space-2);
  color: var(--color-text);
}
.account {
  font-weight: var(--type-title-light-weight);
}
.brand-icon {
  width: 20px;
  height: 20px;
}
/* Wide enough for "Sincronizando…" so the poll cycle does not resize the actions column and move the search button. */
.synced {
  min-width: 14ch;
  color: var(--color-text-subtle);
  text-align: right;
  white-space: nowrap;
}
.avatar-slot {
  flex-shrink: 0;
  width: 22px;
  height: 22px;
  border-radius: var(--radius-full);
  background: var(--color-surface-raised);
}
.synced--error {
  color: var(--color-state-alert);
}
.synced--caution {
  color: var(--color-state-caution);
}
.search {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  height: 32px;
  padding: 0 var(--space-2) 0 var(--space-3);
  border: 0;
  border-radius: var(--radius-full);
  background: var(--color-surface-sunken);
  box-shadow: var(--shadow-sunken);
  color: var(--color-text-subtle);
  font-size: var(--type-body-sm-size);
  text-align: left;
  transition: color var(--motion-fast) var(--motion-ease-out);
}
.search:hover {
  color: var(--color-text-muted);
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
.icon-btn,
.wc {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border: 0;
  border-radius: var(--radius-full);
  background: transparent;
}
.icon-btn {
  color: var(--color-text-subtle);
}
.wc {
  color: var(--color-text-muted);
}
.icon-btn:hover,
.icon-btn--active,
.wc:hover {
  background: var(--color-surface-raised);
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
  gap: var(--space-1);
  margin: 0 var(--space-3) 0 var(--space-2);
}
.wc--close:hover {
  background: var(--color-state-alert-container);
  color: var(--color-state-alert);
}
</style>

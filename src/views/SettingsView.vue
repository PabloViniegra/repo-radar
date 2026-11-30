<script setup lang="ts">
import { ref } from 'vue'
import AppButton from '@/components/ui/AppButton.vue'
import KbdKey from '@/components/ui/KbdKey.vue'
import UserAvatar from '@/components/ui/UserAvatar.vue'
import RepoName from '@/components/domain/RepoName.vue'
import { useAuthStore } from '@/stores/auth'
import { useDashboardStore } from '@/stores/dashboard'
import { useSettingsStore, type ThemePref } from '@/stores/settings'
import { isMac } from '@/platform/tauri'
import { clockTime } from '@/domain/time'

const auth = useAuthStore()
const dashboard = useDashboardStore()
const settings = useSettingsStore()

const themes: { id: ThemePref; label: string }[] = [
  { id: 'system', label: 'System' },
  { id: 'dark', label: 'Dark' },
  { id: 'light', label: 'Light' },
]

const shortcuts: [string[], string][] = [
  [[isMac ? '⌘' : 'Ctrl', 'K'], 'Command palette'],
  [['/'], 'Filter the list, or search'],
  [['R'], 'Refresh'],
  [['G', 'O'], 'Go to Overview'],
  [['G', 'P'], 'Go to Pull requests'],
  [['G', 'A'], 'Go to Actions'],
  [['G', 'I'], 'Go to Issues'],
  [['G', 'S'], 'Go to Settings'],
  [['J'], 'Next item in a list'],
  [['K'], 'Previous item in a list'],
  [['↵'], 'Open on GitHub (also O)'],
]

const confirmingSignOut = ref(false)

async function signOut() {
  await auth.signOut()
  dashboard.reset()
}
</script>

<template>
  <div class="page" :class="$style.settings">
    <header class="page-header"><h1 class="t-headline-lg">Settings</h1></header>

    <section class="card" :class="$style.group">
      <h2 class="t-title">Account</h2>
      <div :class="$style.setting">
        <div v-if="dashboard.viewer" :class="$style.account">
          <UserAvatar :src="dashboard.viewer.avatarUrl" :login="dashboard.viewer.login" :size="32" />
          <div>
            <p class="t-title">{{ dashboard.viewer.name ?? dashboard.viewer.login }}</p>
            <p class="t-body-sm muted">@{{ dashboard.viewer.login }}</p>
          </div>
        </div>
        <div v-if="confirmingSignOut" :class="$style.confirm">
          <span class="t-body-sm muted">Removes your token from the keychain.</span>
          <AppButton variant="ghost" @click="confirmingSignOut = false">Cancel</AppButton>
          <AppButton variant="danger" icon="sign-out" @click="signOut">Sign out</AppButton>
        </div>
        <AppButton v-else variant="secondary" icon="sign-out" @click="confirmingSignOut = true">Sign out…</AppButton>
      </div>
      <p v-if="dashboard.rateLimit" class="t-caption subtle">
        API quota: {{ dashboard.rateLimit.remaining }} / {{ dashboard.rateLimit.limit }} · resets at
        {{ clockTime(dashboard.rateLimit.resetAt) }}
      </p>
    </section>

    <section class="card" :class="$style.group">
      <h2 class="t-title">Appearance</h2>
      <div :class="$style.setting">
        <span>Theme</span>
        <div :class="$style.segmented" role="radiogroup" aria-label="Theme">
          <button v-for="t in themes" :key="t.id" role="radio" :aria-checked="settings.theme === t.id" :class="{ [$style.on]: settings.theme === t.id }" @click="settings.theme = t.id">
            {{ t.label }}
          </button>
        </div>
      </div>
    </section>

    <section class="card" :class="$style.group">
      <h2 class="t-title">Sync</h2>
      <label :class="$style.setting">
        <span>Refresh every</span>
        <select v-model.number="settings.pollMinutes" :class="$style.select">
          <option :value="1">1 minute</option>
          <option :value="2">2 minutes</option>
          <option :value="5">5 minutes</option>
          <option :value="10">10 minutes</option>
          <option :value="30">30 minutes</option>
        </select>
      </label>
      <label :class="$style.setting">
        <span>
          Repositories checked for Actions
          <span class="t-caption subtle" :class="$style.block">One REST request per repository on every sync</span>
        </span>
        <select v-model.number="settings.actionsRepoLimit" :class="$style.select">
          <option :value="5">5</option>
          <option :value="10">10</option>
          <option :value="15">15</option>
          <option :value="25">25</option>
          <option :value="40">40</option>
        </select>
      </label>
      <label :class="$style.setting">
        <span>Show archived repositories</span>
        <input v-model="settings.showArchived" type="checkbox" :class="$style.toggle" />
      </label>
      <label :class="$style.setting">
        <span>Show forks</span>
        <input v-model="settings.showForks" type="checkbox" :class="$style.toggle" />
      </label>
    </section>

    <section class="card" :class="$style.group">
      <h2 class="t-title">Notifications</h2>
      <label :class="$style.setting">
        <span>
          Notify on changes
          <span class="t-caption subtle" :class="$style.block">CI starts failing on a default branch, or a new review is requested</span>
        </span>
        <input v-model="settings.notifications" type="checkbox" :class="$style.toggle" />
      </label>
    </section>

    <section class="card" :class="$style.group">
      <h2 class="t-title">Pinned repositories</h2>
      <p v-if="!settings.pinned.length" class="t-body-sm muted">Pin repositories from the Overview list to keep them in the sidebar.</p>
      <div v-for="name in settings.pinned" :key="name" :class="$style.setting">
        <RepoName :full="name" />
        <AppButton size="sm" variant="ghost" icon="x" label="Unpin" icon-only @click="settings.togglePin(name)" />
      </div>
    </section>

    <section class="card" :class="$style.group">
      <h2 class="t-title">Keyboard shortcuts</h2>
      <div v-for="[keys, action] in shortcuts" :key="action" :class="[$style.setting, $style.shortcut]">
        <span class="muted">{{ action }}</span>
        <span :class="$style.keys"><KbdKey v-for="k in keys" :key="k">{{ k }}</KbdKey></span>
      </div>
    </section>
  </div>
</template>

<style module>
.settings {
  max-width: 720px;
}
.group {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  padding: var(--space-4);
}
.group + .group {
  margin-top: var(--space-4);
}
.setting {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-4);
  min-height: 32px;
}
.shortcut {
  min-height: 24px;
}
.block {
  display: block;
}
.account {
  display: flex;
  align-items: center;
  gap: var(--space-3);
}
.confirm {
  display: flex;
  align-items: center;
  gap: var(--space-2);
}
.keys {
  display: inline-flex;
  gap: var(--space-1);
}
.segmented {
  display: inline-flex;
  padding: 2px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-surface-subtle);
}
.segmented button {
  height: 26px;
  padding: 0 var(--space-3);
  border: 0;
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--color-text-muted);
  font-size: var(--type-body-sm-size);
  font-weight: var(--type-body-medium-weight);
}
.segmented button.on {
  background: var(--color-surface);
  color: var(--color-text);
  box-shadow: 0 0 0 1px var(--color-border);
}
.select {
  height: 32px;
  padding: 0 var(--space-2);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-surface);
  font-size: var(--type-body-sm-size);
}
.toggle {
  appearance: none;
  position: relative;
  width: 32px;
  height: 18px;
  margin: 0;
  flex-shrink: 0;
  border-radius: var(--radius-full);
  background: var(--color-surface-muted);
  box-shadow: inset 0 0 0 1px var(--color-border-strong);
  transition: background-color var(--motion-fast) var(--motion-ease-out);
}
.toggle::after {
  content: '';
  position: absolute;
  top: 2px;
  left: 2px;
  width: 14px;
  height: 14px;
  border-radius: var(--radius-full);
  background: var(--color-text-muted);
  transition: transform var(--motion-fast) var(--motion-ease-out);
}
.toggle:checked {
  background: var(--color-primary);
}
.toggle:checked::after {
  transform: translateX(14px);
  background: var(--color-on-primary);
}
</style>

<script setup lang="ts">
import { ref } from 'vue'
import AppButton from '@/components/ui/AppButton.vue'
import KbdKey from '@/components/ui/KbdKey.vue'
import AppSelect from '@/components/ui/AppSelect.vue'
import SegmentedControl from '@/components/ui/SegmentedControl.vue'
import ToggleSwitch from '@/components/ui/ToggleSwitch.vue'
import UserAvatar from '@/components/ui/UserAvatar.vue'
import EveSettingsSection from '@/components/domain/EveSettingsSection.vue'
import RepoName from '@/components/domain/RepoName.vue'
import { useAuthStore } from '@/stores/auth'
import { useDashboard } from '@/queries/useDashboard'
import { useSettingsStore, type ThemePref } from '@/stores/settings'
import { isMac } from '@/platform/tauri'
import { clockTime } from '@/domain/time'
import { shortcutGroups } from '@/domain/shortcuts'

const auth = useAuthStore()
const dashboard = useDashboard()
const settings = useSettingsStore()

const themes: { id: ThemePref; label: string }[] = [
  { id: 'system', label: 'Sistema' },
  { id: 'dark', label: 'Oscuro' },
  { id: 'light', label: 'Claro' },
]

const pollOptions = [1, 2, 5, 10, 30].map((m) => ({ value: m, label: m === 1 ? '1 minuto' : `${m} minutos` }))
const actionsLimitOptions = [5, 10, 15, 25, 40].map((n) => ({ value: n, label: String(n) }))

const shortcuts = shortcutGroups(isMac ? '⌘' : 'Ctrl')

const confirmingSignOut = ref(false)

async function signOut() {
  await auth.signOut()
}
</script>

<template>
  <div class="page" :class="$style.settings">
    <header class="page-header"><h1 class="t-headline-lg">Ajustes</h1></header>

    <section class="panel" :class="$style.group">
      <h2 class="t-title">Cuenta</h2>
      <div :class="$style.setting">
        <div v-if="dashboard.viewer" :class="$style.account">
          <UserAvatar :src="dashboard.viewer.avatarUrl" :login="dashboard.viewer.login" :size="32" />
          <div>
            <p class="t-title">{{ dashboard.viewer.name ?? dashboard.viewer.login }}</p>
            <p class="t-body-sm muted">@{{ dashboard.viewer.login }}</p>
          </div>
        </div>
        <div v-if="confirmingSignOut" :class="$style.confirm">
          <span class="t-body-sm muted">Elimina tu token del llavero del sistema.</span>
          <AppButton variant="ghost" @click="confirmingSignOut = false">Cancelar</AppButton>
          <AppButton variant="danger" icon="sign-out" @click="signOut">Cerrar sesión</AppButton>
        </div>
        <AppButton v-else variant="secondary" icon="sign-out" @click="confirmingSignOut = true">Cerrar sesión…</AppButton>
      </div>
      <p v-if="dashboard.rateLimit" class="t-caption subtle">
        Cuota de la API: {{ dashboard.rateLimit.remaining }} / {{ dashboard.rateLimit.limit }} · se reinicia a las
        {{ clockTime(dashboard.rateLimit.resetAt) }}
      </p>
    </section>

    <EveSettingsSection />

    <section class="panel" :class="$style.group">
      <h2 class="t-title">Apariencia</h2>
      <div :class="$style.setting">
        <span>Tema</span>
        <SegmentedControl v-model="settings.theme" :options="themes" label="Tema" />
      </div>
    </section>

    <section class="panel" :class="$style.group">
      <h2 class="t-title">Sincronización</h2>
      <label :class="$style.setting">
        <span>Actualizar cada</span>
        <AppSelect v-model="settings.pollMinutes" :options="pollOptions" label="Actualizar cada" />
      </label>
      <label :class="$style.setting">
        <span>
          Repositorios revisados para Actions
          <span class="t-caption subtle" :class="$style.block">Una petición REST por repositorio en cada sincronización</span>
        </span>
        <AppSelect v-model="settings.actionsRepoLimit" :options="actionsLimitOptions" label="Repositorios revisados para Actions" />
      </label>
      <label :class="$style.setting">
        <span>Mostrar repositorios archivados</span>
        <ToggleSwitch v-model="settings.showArchived" />
      </label>
      <label :class="$style.setting">
        <span>Mostrar forks</span>
        <ToggleSwitch v-model="settings.showForks" />
      </label>
      <label :class="$style.setting">
        <span>
          Incluir PRs de bots en contadores y alertas
          <span class="t-caption subtle" :class="$style.block">Cuando está desactivado, Dependabot y Renovate se agrupan al final de Pull requests</span>
        </span>
        <ToggleSwitch v-model="settings.showBotPrs" />
      </label>
    </section>

    <section class="panel" :class="$style.group">
      <h2 class="t-title">Notificaciones</h2>
      <label :class="$style.setting">
        <span>
          Avisar cuando haya cambios
          <span class="t-caption subtle" :class="$style.block">Cuando falle la CI en una rama principal o te pidan una revisión</span>
        </span>
        <ToggleSwitch v-model="settings.notifications" />
      </label>
    </section>

    <section class="panel" :class="$style.group">
      <h2 class="t-title">Repositorios fijados</h2>
      <p v-if="!settings.pinned.length" class="t-body-sm muted">Fija repositorios desde la lista de Resumen para verlos en el filtro Fijados.</p>
      <div v-for="name in settings.pinned" :key="name" :class="$style.setting">
        <RepoName :full="name" />
        <AppButton size="sm" variant="ghost" icon="x" label="Desfijar" icon-only @click="settings.togglePin(name)" />
      </div>
    </section>

    <section class="panel" :class="$style.group">
      <h2 class="t-title">Atajos de teclado</h2>
      <label :class="$style.setting">
        <span>
          Atajos sin modificador
          <span class="t-caption subtle" :class="$style.block">Letras y signos como J, K o /. Los atajos con Ctrl o ⌘ siguen disponibles.</span>
        </span>
        <ToggleSwitch v-model="settings.characterShortcuts" />
      </label>
      <div v-for="g in shortcuts" :key="g.title" :class="$style['shortcut-group']">
        <h3 class="t-caption subtle">{{ g.title }}</h3>
        <div v-for="s in g.shortcuts" :key="s.label" :class="[$style.setting, $style.shortcut]">
          <span class="muted">{{ s.label }}</span>
          <span :class="$style.keys"><KbdKey v-for="k in s.keys" :key="k">{{ k }}</KbdKey></span>
        </div>
      </div>
    </section>
  </div>
</template>

<style module>
.settings > section {
  max-width: 672px;
}
.group {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  padding: var(--space-4);
}
.settings > section + section {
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
.shortcut-group {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
}
.shortcut-group + .shortcut-group {
  margin-top: var(--space-2);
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
</style>

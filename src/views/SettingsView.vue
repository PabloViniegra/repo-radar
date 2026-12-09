<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppSelect from '@/components/ui/AppSelect.vue'
import KbdKey from '@/components/ui/KbdKey.vue'
import SegmentedControl from '@/components/ui/SegmentedControl.vue'
import ToggleSwitch from '@/components/ui/ToggleSwitch.vue'
import AccountSettingsSection from '@/components/domain/AccountSettingsSection.vue'
import EveSettingsSection from '@/components/domain/EveSettingsSection.vue'
import PinnedReposSection from '@/components/domain/PinnedReposSection.vue'
import { useShortcutHelp } from '@/composables/useShortcutHelp'
import { actionsLimitOptions, estimateActionsRequestsPerHour, pollMinuteOptions } from '@/domain/settings'
import type { SegmentedOption } from '@/domain/types'
import { appVersion, checkNotificationPermission, isMac, type NotificationPermissionState } from '@/platform/tauri'
import { useDashboard } from '@/queries/useDashboard'
import { useSettingsStore, type ThemePref } from '@/stores/settings'
import { WORKFLOW_RUNS_PER_REPO } from '@/services/github/api'

const dashboard = useDashboard()
const settings = useSettingsStore()
const shortcutHelp = useShortcutHelp()

const themes: SegmentedOption<ThemePref>[] = [
  { id: 'system', label: 'Sistema' },
  { id: 'dark', label: 'Oscuro' },
  { id: 'light', label: 'Claro' },
]

const modKey = isMac ? '⌘' : 'Ctrl'
const notifPermission = ref<NotificationPermissionState>('unknown')
const version = ref<string | null>(null)

const pollOptions = computed(() => pollMinuteOptions(settings.pollMinutes))
const actionsOptions = computed(() => actionsLimitOptions(settings.actionsRepoLimit))

const actionsQuota = computed(() =>
  estimateActionsRequestsPerHour(settings.pollMinutes, settings.actionsRepoLimit, dashboard.rateLimit?.limit ?? 5000),
)

async function refreshNotificationPermission(request = false): Promise<void> {
  notifPermission.value = await checkNotificationPermission(request)
}

watch(
  () => settings.notifications,
  (enabled) => {
    if (enabled) void refreshNotificationPermission(true)
  },
)

// Notifications default to on, so a fresh install would never be prompted otherwise.
onMounted(() => {
  if (settings.notifications) void refreshNotificationPermission(true)

  appVersion().then((v) => (version.value = v), (err) => console.warn('[version]', err))
})
</script>

<template>
  <div class="page">
    <header class="page-header"><h1 class="t-headline-lg">Ajustes</h1></header>

    <div :class="$style.grid">
      <div :class="$style.column">
        <AccountSettingsSection />

        <section class="section">
          <div class="section-header"><h2 class="t-headline-md">Sincronización</h2></div>
          <div class="panel">
            <div class="list">
              <div :class="$style.setting">
                <span>Actualizar cada</span>
                <AppSelect v-model="settings.pollMinutes" :options="pollOptions" label="Actualizar cada" />
              </div>

              <div :class="$style.setting">
                <div :class="$style.copy">
                  <span>Repositorios revisados para Actions</span>
                  <span class="t-caption subtle">Los más activos, con prioridad para los fijados; si los fijados superan el límite, se revisan todos. Hasta {{ WORKFLOW_RUNS_PER_REPO }} ejecuciones por repositorio.</span>
                  <span class="t-caption" :class="actionsQuota.high ? $style.caution : 'subtle'">
                    Consumo estimado: <span class="t-mono">~{{ actionsQuota.perHour }} req/h</span>
                    <template v-if="actionsQuota.high"> · alto frente a tu cuota por hora</template>
                  </span>
                </div>
                <AppSelect v-model="settings.actionsRepoLimit" :options="actionsOptions" label="Repositorios revisados para Actions" />
              </div>
            </div>
          </div>
        </section>

        <section class="section">
          <div class="section-header"><h2 class="t-headline-md">Visibilidad</h2></div>
          <div class="panel">
            <div class="list">
              <div :class="$style.setting">
                <label for="setting-archived">Mostrar repositorios archivados</label>
                <ToggleSwitch id="setting-archived" v-model="settings.showArchived" />
              </div>

              <div :class="$style.setting">
                <label for="setting-forks">Mostrar forks</label>
                <ToggleSwitch id="setting-forks" v-model="settings.showForks" />
              </div>

              <div :class="$style.setting">
                <div :class="$style.copy">
                  <label for="setting-bots">Incluir PRs de bots en contadores y alertas</label>
                  <p id="setting-bots-hint" class="t-caption subtle">Cuando está desactivado, Dependabot y Renovate se agrupan al final de Pull requests.</p>
                </div>
                <ToggleSwitch id="setting-bots" v-model="settings.showBotPrs" aria-describedby="setting-bots-hint" />
              </div>
            </div>
          </div>
        </section>
      </div>

      <div :class="$style.column">
        <section class="section">
          <div class="section-header"><h2 class="t-headline-md">Notificaciones</h2></div>
          <div class="panel">
            <div class="list">
              <div :class="$style.setting">
                <div :class="$style.copy">
                  <label for="setting-notifications">Avisar cuando haya cambios</label>
                  <p id="setting-notifications-hint" class="t-caption subtle">Cuando falle la CI en una rama principal o te pidan una revisión.</p>
                </div>
                <ToggleSwitch id="setting-notifications" v-model="settings.notifications" aria-describedby="setting-notifications-hint" />
              </div>

              <div v-if="settings.notifications && notifPermission === 'denied'" :class="$style.setting" role="status">
                <span class="t-caption" :class="$style.caution">Permiso del sistema desactivado: no recibirás avisos hasta habilitarlo.</span>
                <AppButton size="sm" variant="ghost" @click="refreshNotificationPermission(true)">Solicitar permiso</AppButton>
              </div>
            </div>
          </div>
        </section>

        <section class="section">
          <div class="section-header"><h2 class="t-headline-md">Apariencia y teclado</h2></div>
          <div class="panel">
            <div class="list">
              <div :class="$style.setting">
                <span>Tema</span>
                <SegmentedControl v-model="settings.theme" :options="themes" label="Tema" />
              </div>

              <div :class="$style.setting">
                <div :class="$style.copy">
                  <label for="setting-char-shortcuts">Atajos sin modificador</label>
                  <p id="setting-char-shortcuts-hint" class="t-caption subtle">Teclas directas como j, k o /. Los atajos con {{ modKey }} siguen disponibles.</p>
                </div>
                <ToggleSwitch id="setting-char-shortcuts" v-model="settings.characterShortcuts" aria-describedby="setting-char-shortcuts-hint" />
              </div>

              <div :class="$style.setting">
                <div :class="$style.copy">
                  <span>Referencia de atajos</span>
                  <p class="t-caption subtle">Lista completa de navegación, listas y comandos.</p>
                </div>
                <AppButton size="sm" variant="secondary" @click="shortcutHelp.show()">
                  Ver atajos <KbdKey>?</KbdKey>
                </AppButton>
              </div>
            </div>
          </div>
        </section>

        <PinnedReposSection />
        <EveSettingsSection />
      </div>
    </div>

    <p v-if="version" class="t-caption subtle" :class="$style.version">Repo Radar <span class="t-mono">v{{ version }}</span></p>
  </div>
</template>

<style module>
.grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-8);
  align-items: start;
}
@container content (min-width: 900px) {
  .grid {
    grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr);
    gap: var(--space-6);
  }
}
.column {
  min-width: 0;
}
.setting {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-4);
  padding: var(--space-3);
  min-height: 44px;
}
.copy {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}
.caution {
  color: var(--color-state-caution);
}
.version {
  margin-top: var(--space-8);
}
</style>

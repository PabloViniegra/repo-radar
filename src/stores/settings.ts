import { defineStore } from 'pinia'
import { computed, readonly, ref, watch, watchEffect } from 'vue'
import { DEFAULT_EVE_URL } from '@/domain/eve'
import { isString } from '@/domain/guards'
import { readStoredJson } from '@/platform/storage'

const THEME_PREFS = ['system', 'dark', 'light'] as const

export type ThemePref = (typeof THEME_PREFS)[number]

interface PersistedSettings {
  theme: ThemePref
  pollMinutes: number
  actionsRepoLimit: number
  showArchived: boolean
  showForks: boolean
  showBotPrs: boolean
  notifications: boolean
  characterShortcuts: boolean
  pinned: string[]
  clientId: string
  eveUrl: string
  eveConnected: boolean
}

const KEY = 'repo-radar:settings'

const defaults: PersistedSettings = {
  theme: 'system',
  pollMinutes: 5,
  actionsRepoLimit: 15,
  showArchived: false,
  showForks: true,
  showBotPrs: false,
  notifications: true,
  characterShortcuts: true,
  pinned: [],
  clientId: import.meta.env.VITE_GITHUB_CLIENT_ID ?? '',
  eveUrl: DEFAULT_EVE_URL,
  eveConnected: false,
}

function isThemePref(value: unknown): value is ThemePref {
  return THEME_PREFS.some((pref) => pref === value)
}

export function isSettingsPatch(value: unknown): value is Partial<PersistedSettings> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false

  if ('theme' in value && !isThemePref(value.theme)) return false

  if ('pollMinutes' in value && (typeof value.pollMinutes !== 'number' || !Number.isFinite(value.pollMinutes))) return false

  if ('actionsRepoLimit' in value && (typeof value.actionsRepoLimit !== 'number' || !Number.isFinite(value.actionsRepoLimit))) return false

  if ('showArchived' in value && typeof value.showArchived !== 'boolean') return false

  if ('showForks' in value && typeof value.showForks !== 'boolean') return false

  if ('showBotPrs' in value && typeof value.showBotPrs !== 'boolean') return false

  if ('notifications' in value && typeof value.notifications !== 'boolean') return false

  if ('characterShortcuts' in value && typeof value.characterShortcuts !== 'boolean') return false

  if ('pinned' in value && (!Array.isArray(value.pinned) || !value.pinned.every(isString))) return false

  if ('clientId' in value && typeof value.clientId !== 'string') return false

  if ('eveUrl' in value && typeof value.eveUrl !== 'string') return false

  if ('eveConnected' in value && typeof value.eveConnected !== 'boolean') return false

  return true
}

export const useSettingsStore = defineStore('settings', () => {
  const initial = { ...defaults, ...readStoredJson(KEY, isSettingsPatch) }

  const theme = ref<ThemePref>(initial.theme)
  const pollMinutes = ref(initial.pollMinutes)
  const actionsRepoLimit = ref(initial.actionsRepoLimit)
  const showArchived = ref(initial.showArchived)
  const showForks = ref(initial.showForks)
  const showBotPrs = ref(initial.showBotPrs)
  const notifications = ref(initial.notifications)
  const characterShortcuts = ref(initial.characterShortcuts)
  const pinned = ref<string[]>(initial.pinned)
  const clientId = ref(initial.clientId)
  const eveUrl = ref(initial.eveUrl)
  const eveConnected = ref(initial.eveConnected)
  const media = window.matchMedia('(prefers-color-scheme: dark)')
  const systemDark = ref(media.matches)
  media.addEventListener('change', (e) => (systemDark.value = e.matches))

  const resolvedTheme = computed<'dark' | 'light'>(() =>
    theme.value === 'system' ? (systemDark.value ? 'dark' : 'light') : theme.value,
  )

  watchEffect(() => {
    document.documentElement.dataset.theme = resolvedTheme.value
  })

  watch(
    [theme, pollMinutes, actionsRepoLimit, showArchived, showForks, showBotPrs, notifications, characterShortcuts, pinned, clientId, eveUrl, eveConnected],
    () => {
      const data: PersistedSettings = {
        theme: theme.value,
        pollMinutes: pollMinutes.value,
        actionsRepoLimit: actionsRepoLimit.value,
        showArchived: showArchived.value,
        showForks: showForks.value,
        showBotPrs: showBotPrs.value,
        notifications: notifications.value,
        characterShortcuts: characterShortcuts.value,
        pinned: pinned.value,
        clientId: clientId.value,
        eveUrl: eveUrl.value,
        eveConnected: eveConnected.value,
      }

      try {
        localStorage.setItem(KEY, JSON.stringify(data))
      } catch {
        /* storage unavailable: settings stay in memory */
      }
    },
    { deep: true },
  )

  function isPinned(nameWithOwner: string): boolean {
    return pinned.value.includes(nameWithOwner)
  }

  function togglePin(nameWithOwner: string): void {
    pinned.value = isPinned(nameWithOwner)
      ? pinned.value.filter((p) => p !== nameWithOwner)
      : [...pinned.value, nameWithOwner]
  }

  return {
    theme,
    resolvedTheme,
    systemDark: readonly(systemDark),
    pollMinutes,
    actionsRepoLimit,
    showArchived,
    showForks,
    showBotPrs,
    notifications,
    characterShortcuts,
    pinned,
    clientId,
    eveUrl,
    eveConnected,
    isPinned,
    togglePin,
  }
})

import { defineStore } from 'pinia'
import { computed, readonly, ref, watch, watchEffect } from 'vue'
import { DEFAULT_EVE_URL } from '@/domain/eve'
import { isBoolean, isFiniteNumber, isPlainObject, isString } from '@/domain/guards'
import { readStoredJson, writeStoredJson } from '@/platform/storage'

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
  /** Server the key in the keychain was saved for; empty until a key is stored. */
  eveKeyOrigin: string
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
  eveKeyOrigin: '',
}

function isThemePref(value: unknown): value is ThemePref {
  return THEME_PREFS.some((pref) => pref === value)
}

export function isSettingsPatch(value: unknown): value is Partial<PersistedSettings> {
  if (!isPlainObject(value)) return false

  return (!('theme' in value) || isThemePref(value.theme))
    && (!('pollMinutes' in value) || isFiniteNumber(value.pollMinutes))
    && (!('actionsRepoLimit' in value) || isFiniteNumber(value.actionsRepoLimit))
    && (!('showArchived' in value) || isBoolean(value.showArchived))
    && (!('showForks' in value) || isBoolean(value.showForks))
    && (!('showBotPrs' in value) || isBoolean(value.showBotPrs))
    && (!('notifications' in value) || isBoolean(value.notifications))
    && (!('characterShortcuts' in value) || isBoolean(value.characterShortcuts))
    && (!('pinned' in value) || (Array.isArray(value.pinned) && value.pinned.every(isString)))
    && (!('clientId' in value) || isString(value.clientId))
    && (!('eveUrl' in value) || isString(value.eveUrl))
    && (!('eveConnected' in value) || isBoolean(value.eveConnected))
    && (!('eveKeyOrigin' in value) || isString(value.eveKeyOrigin))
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
  const eveKeyOrigin = ref(initial.eveKeyOrigin)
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
    [theme, pollMinutes, actionsRepoLimit, showArchived, showForks, showBotPrs, notifications, characterShortcuts, pinned, clientId, eveUrl, eveConnected, eveKeyOrigin],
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
        eveKeyOrigin: eveKeyOrigin.value,
      }

      writeStoredJson(KEY, data)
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
    eveKeyOrigin,
    isPinned,
    togglePin,
  }
})

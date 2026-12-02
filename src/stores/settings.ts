import { defineStore } from 'pinia'
import { computed, ref, watch, watchEffect } from 'vue'
import { DEFAULT_EVE_URL } from '@/domain/eve'

export type ThemePref = 'system' | 'dark' | 'light'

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
  eveOnboardingDone: boolean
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
  eveOnboardingDone: false,
}

function load(): PersistedSettings {
  try {
    const raw = localStorage.getItem(KEY)

    // SAFETY: only this store writes KEY, serialising PersistedSettings; malformed JSON falls back to defaults in the catch.

    return raw ? { ...defaults, ...(JSON.parse(raw) as Partial<PersistedSettings>) } : { ...defaults }
  } catch {
    return { ...defaults }
  }
}

export const useSettingsStore = defineStore('settings', () => {
  const initial = load()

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
  const eveOnboardingDone = ref(initial.eveOnboardingDone)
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
    [theme, pollMinutes, actionsRepoLimit, showArchived, showForks, showBotPrs, notifications, characterShortcuts, pinned, clientId, eveUrl, eveOnboardingDone],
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
        eveOnboardingDone: eveOnboardingDone.value,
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
    eveOnboardingDone,
    isPinned,
    togglePin,
  }
})

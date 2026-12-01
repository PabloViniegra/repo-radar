import { defineStore } from 'pinia'
import { ref } from 'vue'
import { useQueryClient } from '@tanstack/vue-query'
import { authCommands, openExternal, type DeviceCode } from '@/platform/tauri'
import { fetchViewer } from '@/services/github/api'
import { GitHubError } from '@/services/github/client'
import { describeFailure } from '@/domain/errors'

/**
 * Classic OAuth scopes. `repo` is needed to read private repos, PRs, issues
 * and Actions runs (GitHub has no read-only equivalent for OAuth apps).
 */
export const OAUTH_SCOPES = 'repo read:org'

type Status = 'loading' | 'signed-out' | 'signed-in'

export const useAuthStore = defineStore('auth', () => {
  const queryClient = useQueryClient()
  const status = ref<Status>('loading')
  const token = ref<string | null>(null)
  const error = ref<string | null>(null)
  const device = ref<DeviceCode | null>(null)
  const polling = ref(false)
  let pollTimer: ReturnType<typeof setTimeout> | null = null

  async function init(): Promise<void> {
    try {
      token.value = await authCommands.getToken()
      status.value = token.value ? 'signed-in' : 'signed-out'
    } catch (err) {
      error.value = describeFailure("Couldn't read your saved session from the system keychain", err instanceof Error ? err.message : String(err), 'Connect GitHub again below.')
      status.value = 'signed-out'
    }
  }

  async function signInWithToken(raw: string): Promise<void> {
    error.value = null
    const candidate = raw.trim()

    if (!candidate) return

    try {
      await fetchViewer(candidate) // validates the token before storing it
      await authCommands.setToken(candidate)
      token.value = candidate
      status.value = 'signed-in'
    } catch (err) {
      error.value =
        err instanceof GitHubError && err.kind === 'auth'
          ? 'GitHub rejected this token. Check that it is complete, not expired, and has the access listed below.'
          : describeFailure("Couldn't connect with this token", err instanceof Error ? err.message : String(err), 'Check your connection and try again.')
    }
  }

  async function startDeviceFlow(clientId: string): Promise<void> {
    error.value = null
    cancelDeviceFlow()

    try {
      device.value = await authCommands.deviceStart(clientId, OAUTH_SCOPES)
      openExternal(device.value.verification_uri)
      polling.value = true
      schedulePoll(clientId, device.value.interval)
    } catch (err) {
      error.value = describeFailure("Couldn't start sign-in with GitHub", err instanceof Error ? err.message : String(err), 'Check the client ID and your connection, then try again.')
    }
  }

  function schedulePoll(clientId: string, intervalSec: number): void {
    pollTimer = setTimeout(() => poll(clientId, intervalSec), intervalSec * 1000)
  }

  async function poll(clientId: string, intervalSec: number): Promise<void> {
    if (!device.value || !polling.value) return

    try {
      const result = await authCommands.devicePoll(clientId, device.value.device_code)

      switch (result.status) {
        case 'pending':
          return schedulePoll(clientId, intervalSec)
        case 'slow_down':
          return schedulePoll(clientId, result.interval + 1)
        case 'success':
          polling.value = false
          device.value = null
          token.value = await authCommands.getToken()
          status.value = token.value ? 'signed-in' : 'signed-out'

          return
        case 'expired':
          error.value = 'The code expired before it was entered. Start again to get a new one.'
          break
        case 'denied':
          error.value = 'Access was denied on GitHub. Start again and choose Authorize to connect.'
          break
      }
    } catch (err) {
      error.value = describeFailure('Sign-in with GitHub stopped', err instanceof Error ? err.message : String(err), 'Start again.')
    }

    cancelDeviceFlow()
  }

  function cancelDeviceFlow(): void {
    if (pollTimer) clearTimeout(pollTimer)
    pollTimer = null
    polling.value = false
    device.value = null
  }

  async function signOut(): Promise<void> {
    cancelDeviceFlow()

    try {
      await authCommands.logout()
    } finally {
      token.value = null
      status.value = 'signed-out'
      queryClient.clear()
    }
  }

  /** Called by the data layer when GitHub returns 401. */
  function markExpired(): void {
    if (status.value === 'signed-out') return
    error.value = 'Your GitHub session expired. Reconnect to continue.'
    authCommands.logout().catch(() => undefined)
    token.value = null
    status.value = 'signed-out'
    queryClient.clear()
  }

  return {
    status,
    token,
    error,
    device,
    polling,
    init,
    signInWithToken,
    startDeviceFlow,
    cancelDeviceFlow,
    signOut,
    markExpired,
  }
})

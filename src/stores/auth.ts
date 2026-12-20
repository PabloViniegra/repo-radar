import { defineStore } from 'pinia'
import { ref } from 'vue'
import { useQueryClient } from '@tanstack/vue-query'
import { authCommands, openExternal, type DeviceCode } from '@/platform/tauri'
import { verifyToken } from '@/services/github/api'
import { GitHubError } from '@/services/github/client'
import { REQUIRED_SCOPES, missingScopes } from '@/domain/tokens'

/**
 * Classic OAuth scopes. `repo` is needed to read private repos, PRs, issues
 * and Actions runs (GitHub has no read-only equivalent for OAuth apps).
 */
export const OAUTH_SCOPES = REQUIRED_SCOPES.join(' ')

type Status = 'loading' | 'signed-out' | 'signed-in'

export interface AuthError {
  message: string
  detail?: string
}

function failure(what: string, recovery: string, detail: string): AuthError {
  return { message: `${what}. ${recovery}`, detail: detail.trim() || undefined }
}

export const useAuthStore = defineStore('auth', () => {
  const queryClient = useQueryClient()
  const status = ref<Status>('loading')
  const token = ref<string | null>(null)
  const error = ref<AuthError | null>(null)
  const device = ref<DeviceCode | null>(null)
  const polling = ref(false)
  let pollTimer: ReturnType<typeof setTimeout> | null = null

  async function init(): Promise<void> {
    try {
      token.value = await authCommands.getToken()
      status.value = token.value ? 'signed-in' : 'signed-out'
    } catch (err) {
      error.value = failure('No se pudo leer tu sesión guardada en el llavero del sistema', 'Vuelve a conectar con GitHub abajo.', err instanceof Error ? err.message : String(err))
      status.value = 'signed-out'
    }
  }

  async function signInWithToken(raw: string): Promise<void> {
    error.value = null
    const candidate = raw.trim()

    if (!candidate) return

    try {
      const missing = missingScopes(await verifyToken(candidate))

      if (missing.length) {
        error.value = { message: `Al token le falta ${missing.join(' y ')}. Crea uno nuevo con ${REQUIRED_SCOPES.join(' y ')}.` }

        return
      }

      await authCommands.setToken(candidate)
      token.value = candidate
      status.value = 'signed-in'
    } catch (err) {
      error.value =
        err instanceof GitHubError && err.kind === 'auth'
          ? { message: 'GitHub rechazó este token. Comprueba que esté completo y no haya caducado.' }
          : failure('No se pudo conectar con este token', 'Comprueba tu conexión e inténtalo de nuevo.', err instanceof Error ? err.message : String(err))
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
      error.value = failure('No se pudo iniciar sesión en GitHub', 'Comprueba el Client ID y tu conexión, e inténtalo de nuevo.', err instanceof Error ? err.message : String(err))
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
          error.value = { message: 'El código caducó antes de introducirlo. Empieza de nuevo para obtener otro.' }
          break
        case 'denied':
          error.value = { message: 'Se denegó el acceso en GitHub. Empieza de nuevo y elige Autorizar para conectar.' }
          break
      }
    } catch (err) {
      error.value = failure('Se interrumpió el inicio de sesión en GitHub', 'Empieza de nuevo.', err instanceof Error ? err.message : String(err))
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
    error.value = { message: 'Tu sesión de GitHub ha caducado. Vuelve a conectar para continuar.' }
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

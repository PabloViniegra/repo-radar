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

interface DevicePoll {
  flow: number
  clientId: string
  deviceCode: string
}

export const useAuthStore = defineStore('auth', () => {
  const queryClient = useQueryClient()
  const status = ref<Status>('loading')
  const token = ref<string | null>(null)
  const error = ref<AuthError | null>(null)
  const device = ref<DeviceCode | null>(null)
  const polling = ref(false)
  let pollTimer: ReturnType<typeof setTimeout> | null = null
  let currentFlow = 0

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

    cancelDeviceFlow()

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
    const flow = currentFlow

    try {
      const code = await authCommands.deviceStart(clientId, OAUTH_SCOPES)

      if (flow !== currentFlow) return

      device.value = code
      openExternal(code.verification_uri)
      polling.value = true
      schedulePoll({ flow, clientId, deviceCode: code.device_code }, code.interval)
    } catch (err) {
      if (flow !== currentFlow) return

      error.value = failure('No se pudo iniciar sesión en GitHub', 'Comprueba el Client ID y tu conexión, e inténtalo de nuevo.', err instanceof Error ? err.message : String(err))
    }
  }

  function schedulePoll(request: DevicePoll, intervalSec: number): void {
    pollTimer = setTimeout(() => poll(request, intervalSec), intervalSec * 1000)
  }

  async function poll(request: DevicePoll, intervalSec: number): Promise<void> {
    try {
      const result = await authCommands.devicePoll(request.clientId, request.deviceCode)

      if (request.flow !== currentFlow) {
        if (result.status === 'success') await discardLateToken()

        return
      }

      switch (result.status) {
        case 'pending':
          return schedulePoll(request, intervalSec)
        case 'slow_down':
          return schedulePoll(request, result.interval + 1)
        case 'success': {
          const stored = await authCommands.getToken()

          if (request.flow !== currentFlow) return await discardLateToken()

          token.value = stored
          status.value = stored ? 'signed-in' : 'signed-out'
          break
        }

        case 'expired':
          error.value = { message: 'El código caducó antes de introducirlo. Empieza de nuevo para obtener otro.' }
          break
        case 'denied':
          error.value = { message: 'Se denegó el acceso en GitHub. Empieza de nuevo y elige Autorizar para conectar.' }
          break
      }
    } catch (err) {
      if (request.flow !== currentFlow) return

      error.value = failure('Se interrumpió el inicio de sesión en GitHub', 'Empieza de nuevo.', err instanceof Error ? err.message : String(err))
    }

    cancelDeviceFlow()
  }

  // Rust stores the token before the poll returns, so a flow cancelled meanwhile leaves one in the keychain.
  async function discardLateToken(): Promise<void> {
    try {
      await (token.value ? authCommands.setToken(token.value) : authCommands.logout())
    } catch (err) {
      error.value = failure('No se pudo borrar del llavero el token de un inicio de sesión cancelado', 'Revoca el acceso de Repo Radar en GitHub.', err instanceof Error ? err.message : String(err))
    }
  }

  function cancelDeviceFlow(): void {
    currentFlow += 1

    if (pollTimer) clearTimeout(pollTimer)
    pollTimer = null
    polling.value = false
    device.value = null
  }

  /** Resolves to false, keeping the session, when the token could not be removed from the keychain. */
  async function signOut(): Promise<boolean> {
    error.value = null
    cancelDeviceFlow()

    try {
      await authCommands.logout()
    } catch (err) {
      error.value = failure('No se pudo borrar tu token del llavero del sistema', 'La sesión sigue abierta; inténtalo de nuevo.', err instanceof Error ? err.message : String(err))

      return false
    }

    token.value = null
    status.value = 'signed-out'
    queryClient.clear()

    return true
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

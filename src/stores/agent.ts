import type { ClientSessionState } from 'eve/client'
import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { describeFailure } from '@/domain/errors'
import { DEFAULT_EVE_URL, defaultPromptForContext, normalizeEveUrl, type AgentContext } from '@/domain/eve'
import { readStoredJson } from '@/platform/storage'
import { eveCommands } from '@/platform/tauri'
import { checkEveHealth, type EveHealthOptions, type EveHealthStatus } from '@/services/eve/client'
import { useSettingsStore } from './settings'

const SESSION_KEY = 'repo-radar:eve-session'

interface StoredEveSession {
  baseUrl: string
  session: ClientSessionState
}

export function isStoredEveSession(value: unknown): value is StoredEveSession {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false

  if (!('baseUrl' in value) || typeof value.baseUrl !== 'string') return false

  if (!('session' in value) || typeof value.session !== 'object' || value.session === null || Array.isArray(value.session)) return false

  const session = value.session

  if (!('sessionId' in session) || typeof session.sessionId !== 'string') return false

  if (!('streamIndex' in session) || typeof session.streamIndex !== 'number' || !Number.isFinite(session.streamIndex)) return false

  if ('inbox' in session && session.inbox !== undefined && typeof session.inbox !== 'string') return false

  return true
}

function saveSession(entry: StoredEveSession | undefined): void {
  try {
    if (!entry) localStorage.removeItem(SESSION_KEY)
    else localStorage.setItem(SESSION_KEY, JSON.stringify(entry))
  } catch {
    /* storage unavailable: session cursor stays in memory */
  }
}

export const useAgentStore = defineStore('agent', () => {
  const settings = useSettingsStore()
  const open = ref(false)
  const busy = ref(false)
  const context = ref<AgentContext | null>(null)
  const pendingDraft = ref('')
  const hasToken = ref(false)
  const tokenLoaded = ref(false)
  const tokenError = ref<string | null>(null)
  const savedSession = ref(readStoredJson(SESSION_KEY, isStoredEveSession))

  // Eve is opt-in: the bundled default URL alone does not count until a connection check succeeds.
  // A saved session or a custom URL predates this flag and shows the user had already set Eve up.
  if (savedSession.value || ![DEFAULT_EVE_URL, ''].includes(normalizeEveUrl(settings.eveUrl))) settings.eveConnected = true

  const configured = computed(() => settings.eveConnected && Boolean(normalizeEveUrl(settings.eveUrl)))

  function show(): void {
    open.value = true
  }

  function hide(): void {
    open.value = false
  }

  function toggle(): void {
    open.value = !open.value
  }

  function askAbout(ctx: AgentContext, prompt?: string): void {
    context.value = ctx
    pendingDraft.value = prompt ?? defaultPromptForContext(ctx)
    open.value = true
  }

  function clearContext(): void {
    context.value = null
  }

  function consumeDraft(): string {
    const draft = pendingDraft.value
    pendingDraft.value = ''

    return draft
  }

  function sessionFor(baseUrl: string): ClientSessionState | undefined {
    return savedSession.value?.baseUrl === baseUrl ? savedSession.value.session : undefined
  }

  function persistSession(baseUrl: string, session: ClientSessionState | undefined): void {
    const entry = session ? { baseUrl, session } : undefined
    savedSession.value = entry
    saveSession(entry)
  }

  async function readToken(): Promise<string | null> {
    try {
      const token = await eveCommands.getToken()
      hasToken.value = Boolean(token)
      tokenLoaded.value = true

      return token
    } catch {
      return null
    }
  }

  async function initToken(): Promise<void> {
    if (tokenLoaded.value) return
    await readToken()
  }

  async function saveToken(token: string): Promise<boolean> {
    tokenError.value = null

    try {
      await eveCommands.setToken(token)
      hasToken.value = Boolean(token.trim())
      tokenLoaded.value = true

      return true
    } catch (err) {
      const detail = err instanceof Error ? err.message : String(err)
      tokenError.value = describeFailure('No se pudo guardar la clave en el llavero', detail, 'Comprueba el llavero del sistema y vuelve a intentarlo.')

      return false
    }
  }

  async function clearToken(): Promise<void> {
    tokenError.value = null

    try {
      await eveCommands.deleteToken()
      hasToken.value = false
      tokenLoaded.value = true
    } catch (err) {
      const detail = err instanceof Error ? err.message : String(err)
      tokenError.value = describeFailure('No se pudo eliminar la clave del llavero', detail, 'Vuelve a intentarlo en unos segundos.')
    }
  }

  async function resolveBaseUrl(rawUrl: string): Promise<string> {
    const target = normalizeEveUrl(rawUrl)

    if (!target) return ''

    try {
      return await eveCommands.proxyUrl(target)
    } catch {
      // Plain browser preview outside Tauri has no IPC proxy; fall back to direct URL.
      return target
    }
  }

  async function checkConnection(rawUrl: string, options?: EveHealthOptions): Promise<EveHealthStatus> {
    const health = await checkEveHealth(await resolveBaseUrl(rawUrl), readToken, options)

    if (health.ok) settings.eveConnected = true

    return health
  }

  function setBusy(value: boolean): void {
    busy.value = value
  }

  return {
    open,
    busy,
    context,
    pendingDraft,
    hasToken,
    configured,
    tokenLoaded,
    tokenError,
    savedSession,
    show,
    hide,
    toggle,
    setBusy,
    askAbout,
    clearContext,
    consumeDraft,
    sessionFor,
    persistSession,
    readToken,
    initToken,
    saveToken,
    clearToken,
    resolveBaseUrl,
    checkConnection,
  }
})

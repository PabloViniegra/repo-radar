import type { ClientSessionState } from 'eve/client'
import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { describeFailure } from '@/domain/errors'
import { DEFAULT_EVE_URL, defaultPromptForContext, eveOrigin, normalizeEveUrl, type AgentContext } from '@/domain/eve'
import { isFiniteNumber, isPlainObject, isString } from '@/domain/guards'
import { readStoredJson, writeStoredJson } from '@/platform/storage'
import { eveCommands } from '@/platform/tauri'
import { checkEveHealth, type EveHealthOptions, type EveHealthStatus } from '@/services/eve/client'
import { useSettingsStore } from './settings'

export interface ConnectionCheck extends EveHealthOptions {
  /** Key to try before saving it; the stored one is used when omitted. */
  key?: string
}

const SESSION_KEY = 'repo-radar:eve-session'

interface StoredEveSession {
  baseUrl: string
  session: ClientSessionState
}

export function isStoredEveSession(value: unknown): value is StoredEveSession {
  if (!isPlainObject(value) || !('baseUrl' in value) || !isString(value.baseUrl) || !('session' in value) || !isPlainObject(value.session)) return false

  const { session } = value

  return 'sessionId' in session && isString(session.sessionId)
    && 'streamIndex' in session && isFiniteNumber(session.streamIndex)
    && (!('inbox' in session) || session.inbox === undefined || isString(session.inbox))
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
  // Keys saved before they were tied to a server belong to the one configured at launch, even if the URL changes later.
  const legacyKeyOrigin = eveOrigin(settings.eveUrl)
  const savedSession = ref(readStoredJson(SESSION_KEY, isStoredEveSession))

  // Eve is opt-in: the bundled default URL alone does not count until a connection check succeeds.
  // A saved session or a custom URL predates this flag and shows the user had already set Eve up.
  if (savedSession.value || ![DEFAULT_EVE_URL, ''].includes(normalizeEveUrl(settings.eveUrl))) settings.eveConnected = true

  const configured = computed(() => settings.eveConnected && Boolean(normalizeEveUrl(settings.eveUrl)))

  const foreignKeyOrigin = computed(() => {
    const current = eveOrigin(settings.eveUrl)

    return hasToken.value && current && settings.eveKeyOrigin !== current ? settings.eveKeyOrigin : null
  })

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
    writeStoredJson(SESSION_KEY, entry)
  }

  function forgetConversation(): void {
    persistSession('', undefined)
    context.value = null
    pendingDraft.value = ''
    open.value = false
  }

  async function readToken(): Promise<string | null> {
    try {
      const token = await eveCommands.getToken()
      hasToken.value = Boolean(token)
      tokenLoaded.value = true

      if (token && !settings.eveKeyOrigin) settings.eveKeyOrigin = legacyKeyOrigin

      return token
    } catch {
      return null
    }
  }

  /** The key only travels to the server it was saved for. */
  async function readTokenFor(url: string): Promise<string | null> {
    const token = await readToken()
    const origin = eveOrigin(url)

    return origin && settings.eveKeyOrigin === origin ? token : null
  }

  async function initToken(): Promise<void> {
    if (tokenLoaded.value) return
    await readToken()
  }

  async function saveToken(token: string, url: string): Promise<boolean> {
    tokenError.value = null

    try {
      await eveCommands.setToken(token)
      settings.eveKeyOrigin = eveOrigin(url)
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
      settings.eveKeyOrigin = ''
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

  async function checkConnection(rawUrl: string, { key, ...options }: ConnectionCheck = {}): Promise<EveHealthStatus> {
    return checkEveHealth(await resolveBaseUrl(rawUrl), async () => key ?? readTokenFor(rawUrl), options)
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
    foreignKeyOrigin,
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
    forgetConversation,
    readTokenFor,
    initToken,
    saveToken,
    clearToken,
    resolveBaseUrl,
    checkConnection,
  }
})

// @vitest-environment jsdom
import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { useAgentStore } from '@/stores/agent'
import { useSettingsStore } from '@/stores/settings'
import { useEveConnect } from './useEveConnect'

const OLD = 'https://old.example'
const NEXT = 'https://next.example'

let keychain: string | null
let serverUp: boolean
let sentKeys: (string | null)[]

async function invoke(command: string, args: { token?: string; targetUrl?: string } = {}) {
  if (command === 'eve_get_token') return keychain

  if (command === 'eve_set_token') keychain = args.token ?? null

  if (command === 'eve_delete_token') keychain = null

  return command === 'eve_proxy_url' ? args.targetUrl : null
}

beforeEach(() => {
  localStorage.clear()
  keychain = null
  serverUp = true
  sentKeys = []
  vi.stubGlobal('__TAURI_INTERNALS__', { invoke })
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: () => undefined, removeEventListener: () => undefined }))
  vi.stubGlobal('fetch', async (input: RequestInfo | URL, init?: RequestInit) => {
    sentKeys.push(new Request(input, init).headers.get('Authorization'))

    return serverUp ? Response.json({ ok: true, status: 'ready' }) : new Response('down', { status: 404 })
  })
  setActivePinia(createPinia())
})

afterEach(() => vi.unstubAllGlobals())

async function connectedToOld() {
  const settings = useSettingsStore()
  const agent = useAgentStore()
  settings.eveUrl = OLD
  settings.eveConnected = true
  await agent.saveToken('old-key', OLD)

  return { settings, agent }
}

it('leaves the working connection untouched when the new server does not answer', async () => {
  const { settings } = await connectedToOld()
  const onConnected = vi.fn<() => void>()
  const form = useEveConnect(onConnected)
  form.urlInput.value = NEXT
  form.keyInput.value = 'next-key'
  serverUp = false
  await form.connect()

  expect(form.failure.value).toBeTruthy()
  expect(onConnected).not.toHaveBeenCalled()
  expect(settings.eveUrl).toBe(OLD)
  expect(settings.eveKeyOrigin).toBe(OLD)
  expect(keychain).toBe('old-key')
})

it('never sends the stored key to a different server', async () => {
  const { settings, agent } = await connectedToOld()
  await agent.checkConnection(NEXT)

  expect(sentKeys.length).toBeGreaterThan(0)
  expect(sentKeys.every((key) => key === null)).toBe(true)

  sentKeys = []
  await agent.checkConnection(OLD)
  expect(sentKeys).toContain('Bearer old-key')

  settings.eveUrl = NEXT
  expect(agent.foreignKeyOrigin).toBe(OLD)
})

it('ties a key saved by an earlier version to the server configured at launch', async () => {
  const settings = useSettingsStore()
  settings.eveUrl = OLD
  keychain = 'legacy-key'
  const agent = useAgentStore()
  settings.eveUrl = NEXT

  expect(await agent.readTokenFor(NEXT)).toBeNull()
  expect(await agent.readTokenFor(OLD)).toBe('legacy-key')
  expect(settings.eveKeyOrigin).toBe(OLD)
})

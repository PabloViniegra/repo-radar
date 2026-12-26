// @vitest-environment jsdom
import { createApp } from 'vue'
import { createPinia, setActivePinia } from 'pinia'
import { QueryClient, VueQueryPlugin } from '@tanstack/vue-query'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { PollResult } from '@/platform/tauri'
import { useAuthStore } from './auth'

let keychain: string | null
let keychainFails: boolean
let finishPoll: (result: PollResult) => void

async function invoke(command: string, args: { token?: string } = {}) {
  if (command === 'auth_get_token') return keychain

  if (command === 'auth_device_start') return { device_code: 'dev', user_code: 'ABCD', verification_uri: 'https://github.com/login/device', expires_in: 900, interval: 5 }

  if (command === 'auth_device_poll') {
    return new Promise<PollResult>((resolve) => {
      finishPoll = resolve
    })
  }

  if (command !== 'auth_set_token' && command !== 'auth_logout') return null

  if (keychainFails) throw new Error('Keychain locked')

  keychain = args.token ?? null

  return null
}

function setup() {
  const pinia = createPinia()
  createApp({}).use(pinia).use(VueQueryPlugin, { queryClient: new QueryClient() })
  setActivePinia(pinia)

  return useAuthStore()
}

beforeEach(() => {
  keychain = null
  keychainFails = false
  vi.useFakeTimers()
  vi.stubGlobal('__TAURI_INTERNALS__', { invoke })
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

async function startAndPoll(auth: ReturnType<typeof useAuthStore>): Promise<void> {
  await auth.startDeviceFlow('client')
  await vi.advanceTimersByTimeAsync(5000)
}

// Rust writes the token to the keychain before the poll resolves.
async function authorize(token: string): Promise<void> {
  keychain = token
  finishPoll({ status: 'success' })
  await vi.advanceTimersByTimeAsync(0)
}

it('signs in when the device flow is authorized', async () => {
  const auth = setup()
  await startAndPoll(auth)
  await authorize('device-token')

  expect(auth.status).toBe('signed-in')
  expect(auth.token).toBe('device-token')
})

it('removes the token of a device flow that was cancelled while GitHub was answering', async () => {
  const auth = setup()
  await auth.init()
  await startAndPoll(auth)
  auth.cancelDeviceFlow()
  await authorize('late-token')

  expect(auth.status).toBe('signed-out')
  expect(auth.token).toBeNull()
  expect(keychain).toBeNull()
})

it('restores the pasted token when an older device flow finishes late', async () => {
  vi.stubGlobal('fetch', () => Promise.resolve(Response.json({ login: 'demo' })))
  const auth = setup()
  await startAndPoll(auth)
  await auth.signInWithToken('pasted-token')
  await authorize('late-token')

  expect(auth.token).toBe('pasted-token')
  expect(keychain).toBe('pasted-token')
})

it('keeps the session and explains why when the keychain refuses to delete the token', async () => {
  keychain = 'tok'
  const auth = setup()
  await auth.init()
  keychainFails = true

  expect(await auth.signOut()).toBe(false)
  expect(auth.status).toBe('signed-in')
  expect(auth.error?.detail).toContain('Keychain locked')

  keychainFails = false
  expect(await auth.signOut()).toBe(true)
  expect(auth.status).toBe('signed-out')
  expect(auth.error).toBeNull()
  expect(keychain).toBeNull()
})

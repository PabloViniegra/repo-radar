// @vitest-environment jsdom
import { createApp } from 'vue'
import { createPinia, setActivePinia } from 'pinia'
import { QueryClient, VueQueryPlugin } from '@tanstack/vue-query'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { useAgentStore } from '@/stores/agent'
import { useAuthStore } from '@/stores/auth'
import { useSignOut } from './useSignOut'

const LOCAL_DATA = {
  'repo-radar:snoozed:v1': ['sec:demo/app@1:0:'],
  'repo-radar:attention-skeleton:v1': { rows: 4, height: 180 },
  'repo-radar:visit-changes:v1:demo': { ci: [], reviewIds: null, events: [] },
  'repo-radar:eve-session': { baseUrl: 'https://eve.example', session: { sessionId: 's1', streamIndex: 3 } },
}

const DEFAULT_SKELETON = JSON.stringify({ rows: 3, height: 0 })

const remaining = () => Object.keys(LOCAL_DATA).filter((key) => {
  const stored = localStorage.getItem(key)

  return stored !== null && stored !== '[]' && stored !== DEFAULT_SKELETON
})

let keychainFails: boolean

beforeEach(() => {
  keychainFails = false
  localStorage.clear()

  for (const [key, value] of Object.entries(LOCAL_DATA)) localStorage.setItem(key, JSON.stringify(value))
  vi.stubGlobal('__TAURI_INTERNALS__', {
    invoke: async () => {
      if (keychainFails) throw new Error('Keychain locked')

      return null
    },
  })
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: () => undefined, removeEventListener: () => undefined }))
  const pinia = createPinia()
  createApp({}).use(pinia).use(VueQueryPlugin, { queryClient: new QueryClient() })
  setActivePinia(pinia)
  useAuthStore().$patch({ token: 'tok', status: 'signed-in' })
})

afterEach(() => vi.unstubAllGlobals())

it('removes the account data kept on this computer', async () => {
  await useSignOut()()

  await vi.waitFor(() => expect(remaining()).toEqual([]))
  expect(useAgentStore().savedSession).toBeUndefined()
})

it('keeps the account data when the sign-out fails', async () => {
  keychainFails = true
  await useSignOut()()

  expect(useAuthStore().status).toBe('signed-in')
  expect(remaining()).toEqual(Object.keys(LOCAL_DATA))
})

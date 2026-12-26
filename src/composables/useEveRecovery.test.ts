import type { useEveAgent } from 'eve/vue'
import { expect, it, vi } from 'vitest'
import { ref } from 'vue'
import { useEveRecovery } from './useEveRecovery'

type Agent = ReturnType<typeof useEveAgent>

function setup(session?: Agent['session']['value']) {
  const agent = {
    session: ref(session),
    status: ref<Agent['status']['value']>('idle'),
    error: ref<Error>(),
    resume: vi.fn<Agent['resume']>(() => Promise.reject(new Error('Session not found'))),
  }

  const reset = vi.fn<() => void>()

  return { agent, reset, recovery: useEveRecovery(agent, reset) }
}

it('reconnects without dropping the conversation, and survives a failed reconnection', async () => {
  const { agent, reset, recovery } = setup({ sessionId: 's1', streamIndex: 3 })
  await recovery.recover()

  expect(agent.resume).toHaveBeenCalledOnce()
  expect(reset).not.toHaveBeenCalled()
})

it('resets when there is no session to resume', async () => {
  const { agent, reset, recovery } = setup()
  await recovery.recover()

  expect(agent.resume).not.toHaveBeenCalled()
  expect(reset).toHaveBeenCalledOnce()
})

it('allows a new session while a turn is stuck behind an error, but not during a healthy turn', () => {
  const { agent, recovery } = setup({ sessionId: 's1', streamIndex: 3 })
  agent.status.value = 'busy'
  expect(recovery.canReset.value).toBe(false)

  agent.error.value = new Error('Session not found')
  expect(recovery.canReset.value).toBe(true)
})

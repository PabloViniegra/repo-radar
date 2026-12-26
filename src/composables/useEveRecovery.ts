import { computed, type Ref } from 'vue'
import type { useEveAgent } from 'eve/vue'

type Agent = ReturnType<typeof useEveAgent>

interface ResumableAgent {
  session: Readonly<Ref<Agent['session']['value']>>
  status: Readonly<Ref<Agent['status']['value']>>
  error: Readonly<Ref<Agent['error']['value']>>
  resume: Agent['resume']
}

/** Reconnects to the current session after an error; without one there is nothing to resume, so it resets. */
export function useEveRecovery(eve: ResumableAgent, reset: () => void) {
  const canResume = computed(() => Boolean(eve.session.value))

  // A turn whose session is gone from the server stays busy forever, so an error always unlocks the reset.
  const canReset = computed(() => Boolean(eve.error.value) || (eve.status.value !== 'busy' && eve.status.value !== 'resuming'))

  async function recover(): Promise<void> {
    if (!canResume.value) return reset()

    try {
      await eve.resume()
    } catch {
      /* Transport errors surface through eve.error. */
    }
  }

  return { canResume, canReset, recover }
}

import { nextTick } from 'vue'
import { useAgentStore } from '@/stores/agent'
import { useAuthStore } from '@/stores/auth'
import { useOverviewStore } from '@/stores/overview'
import { useSnoozesStore } from '@/stores/snoozes'
import { useVisitChangesStore } from '@/stores/visitChanges'

/** Explicit sign-out also drops this account's local data; an expired session keeps it for the next sign-in. */
export function useSignOut(): () => Promise<void> {
  const auth = useAuthStore()
  const agent = useAgentStore()
  const overview = useOverviewStore()
  const snoozes = useSnoozesStore()
  const visitChanges = useVisitChangesStore()

  return async () => {
    if (!(await auth.signOut())) return

    // The session views persist state until they unmount.
    await nextTick()
    agent.forgetConversation()
    overview.forgetAttentionSize()
    snoozes.restoreAll()
    visitChanges.forget()
  }
}

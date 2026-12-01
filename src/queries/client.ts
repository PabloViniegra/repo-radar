import { MutationCache, QueryCache, QueryClient, focusManager } from '@tanstack/vue-query'
import { toSyncError } from '@/services/github/client'
import { shouldRetry } from '@/domain/errors'

const MINUTE_MS = 60_000

function refetchOnWindowFocus(client: QueryClient): void {
  // Reporting blur to TanStack would pause retries until the window is focused again, stalling
  // background polling and notifications after one failed sync. Stay "focused" and refetch by hand.
  focusManager.setEventListener((setFocused) => {
    setFocused(true)

    return () => undefined
  })
  // Switching desktop windows does not fire visibilitychange, so follow the window's own focus.
  window.addEventListener('focus', () => {
    void client.refetchQueries({ type: 'active', stale: true }, { cancelRefetch: false })
  })
}

export function createQueryClient(onAuthError: () => void): QueryClient {
  const onError = (error: Error) => {
    if (toSyncError(error).kind === 'auth') onAuthError()
  }

  const client = new QueryClient({
    queryCache: new QueryCache({ onError }),
    mutationCache: new MutationCache({ onError }),
    defaultOptions: {
      queries: {
        staleTime: MINUTE_MS,
        gcTime: 30 * MINUTE_MS,
        retry: (failureCount, error) => shouldRetry(failureCount, toSyncError(error).kind),
        // The client turns unreachable networks into `offline` errors the UI shows; pausing would hide them.
        networkMode: 'always',
        refetchOnWindowFocus: false,
        refetchOnReconnect: true,
      },
      mutations: {
        networkMode: 'always',
      },
    },
  })

  refetchOnWindowFocus(client)

  return client
}

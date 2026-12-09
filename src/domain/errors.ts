import type { SyncError, SyncErrorKind } from './types'

export function describeFailure(what: string, detail: string, recovery: string): string {
  const reason = detail.trim().replace(/[.\s]+$/, '')

  return reason ? `${what} (${reason}). ${recovery}` : `${what}. ${recovery}`
}

const MAX_RETRIES = 2
const NON_RETRYABLE: ReadonlySet<SyncErrorKind> = new Set(['auth', 'rate-limit'])

export function shouldRetry(failureCount: number, kind: SyncErrorKind): boolean {
  return !NON_RETRYABLE.has(kind) && failureCount < MAX_RETRIES
}

const FAILURE_COPY = {
  sync: ['No se pudo sincronizar con GitHub', 'Reintenta ahora o espera a la próxima sincronización.'],
  detail: ['No se pudo cargar el detalle desde GitHub', 'Reintenta ahora.'],
} as const

export type FailureContext = keyof typeof FAILURE_COPY

export function describeSyncError(error: SyncError, context: FailureContext = 'sync'): SyncError {
  if (error.kind === 'rate-limit') return { kind: 'rate-limit', message: error.message, resetAt: error.resetAt }

  if (error.kind !== 'other') return { kind: error.kind, message: error.message }

  const [what, recovery] = FAILURE_COPY[context]

  return { kind: 'other', message: describeFailure(what, error.message, recovery) }
}

// The offline banner already explains stale data, so a view with cached data does not repeat it as an error.
export function showsErrorBanner(error: SyncError | null | undefined, hasData: boolean): error is SyncError {
  return !!error && (!hasData || error.kind !== 'offline')
}

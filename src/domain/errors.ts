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

export function describeSyncError(error: SyncError): SyncError {
  if (error.kind !== 'other') return { kind: error.kind, message: error.message, resetAt: error.resetAt }

  return { kind: 'other', message: describeFailure("Couldn't sync with GitHub", error.message, 'Retry now or wait for the next sync.') }
}

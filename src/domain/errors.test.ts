import { describe, expect, it } from 'vitest'
import { describeFailure, describeSyncError, shouldRetry, showsErrorBanner } from './errors'

describe('describeFailure', () => {
  it('leads with what failed and ends with the recovery', () => {
    expect(describeFailure("Couldn't save the token", 'keychain locked.', 'Unlock it and try again.')).toBe(
      "Couldn't save the token (keychain locked). Unlock it and try again.",
    )
  })

  it('omits the detail when there is none', () => {
    expect(describeFailure("Couldn't sign in", '  ', 'Try again.')).toBe("Couldn't sign in. Try again.")
  })
})

describe('shouldRetry', () => {
  it('never retries auth or rate-limit failures', () => {
    expect(shouldRetry(0, 'auth')).toBe(false)
    expect(shouldRetry(0, 'rate-limit')).toBe(false)
  })

  it('retries transient failures twice', () => {
    expect(shouldRetry(1, 'offline')).toBe(true)
    expect(shouldRetry(2, 'other')).toBe(false)
  })
})

describe('describeSyncError', () => {
  it('keeps classified errors as they are', () => {
    expect(describeSyncError({ kind: 'rate-limit', message: 'Rate limit reached', resetAt: 'x' })).toEqual({
      kind: 'rate-limit',
      message: 'Rate limit reached',
      resetAt: 'x',
    })
  })

  it('wraps unclassified errors with a recovery hint', () => {
    expect(describeSyncError({ kind: 'other', message: 'boom.' }).message).toBe(
      'No se pudo sincronizar con GitHub (boom). Reintenta ahora o espera a la próxima sincronización.',
    )
  })

  it('names a detail fetch without promising a later sync', () => {
    expect(describeSyncError({ kind: 'other', message: 'boom' }, 'detail').message).toBe(
      'No se pudo cargar el detalle desde GitHub (boom). Reintenta ahora.',
    )
  })
})

describe('showsErrorBanner', () => {
  it('leaves offline to the offline banner once the view has data', () => {
    const offline = { kind: 'offline' as const, message: 'x' }

    expect(showsErrorBanner(offline, true)).toBe(false)
    expect(showsErrorBanner(offline, false)).toBe(true)
    expect(showsErrorBanner({ kind: 'other', message: 'x' }, true)).toBe(true)
    expect(showsErrorBanner(null, false)).toBe(false)
  })
})

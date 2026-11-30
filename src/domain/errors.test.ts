import { describe, expect, it } from 'vitest'
import { describeFailure } from './errors'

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

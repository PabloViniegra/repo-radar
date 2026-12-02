import { describe, expect, it } from 'vitest'
import { eveOnboardingDoneAfterTokenChange, shouldOfferEveOnboarding } from './eveSetup'

describe('shouldOfferEveOnboarding', () => {
  it('offers the guide once the keychain was read and holds no Eve key', () => {
    expect(shouldOfferEveOnboarding({ done: false, tokenLoaded: true, hasToken: false })).toBe(true)
  })

  it('waits until the keychain has been read', () => {
    expect(shouldOfferEveOnboarding({ done: false, tokenLoaded: false, hasToken: false })).toBe(false)
  })

  it('skips users who already saved a key', () => {
    expect(shouldOfferEveOnboarding({ done: false, tokenLoaded: true, hasToken: true })).toBe(false)
  })

  it('never returns after being skipped or completed', () => {
    expect(shouldOfferEveOnboarding({ done: true, tokenLoaded: true, hasToken: false })).toBe(false)
  })
})

describe('eveOnboardingDoneAfterTokenChange', () => {
  it('settles the guide when a key appears while it is closed', () => {
    expect(eveOnboardingDoneAfterTokenChange({ done: false, hasToken: true, dialogOpen: false })).toBe(true)
  })

  it('keeps the guide pending while its own form saves the key', () => {
    expect(eveOnboardingDoneAfterTokenChange({ done: false, hasToken: true, dialogOpen: true })).toBe(false)
  })

  it('stays pending without a key', () => {
    expect(eveOnboardingDoneAfterTokenChange({ done: false, hasToken: false, dialogOpen: false })).toBe(false)
  })

  it('never reverts a settled guide when the key is removed', () => {
    expect(eveOnboardingDoneAfterTokenChange({ done: true, hasToken: false, dialogOpen: false })).toBe(true)
  })
})

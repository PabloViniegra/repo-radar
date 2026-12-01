import { describe, expect, it } from 'vitest'
import { remainingTurn } from './turn'

describe('remainingTurn', () => {
  it('returns the degrees left to complete the current turn', () => {
    expect(remainingTurn(90)).toBe(270)
    expect(remainingTurn(450)).toBe(270)
    expect(remainingTurn(359.5)).toBeCloseTo(0.5)
  })

  it('returns zero at rest on a full turn', () => {
    expect(remainingTurn(0)).toBe(0)
    expect(remainingTurn(720)).toBe(0)
  })

  it('handles negative rotations', () => {
    expect(remainingTurn(-90)).toBe(90)
  })
})

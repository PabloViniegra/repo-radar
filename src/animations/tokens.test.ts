import { describe, expect, it } from 'vitest'
import { parseEase, toSeconds } from './tokens'

describe('toSeconds', () => {
  it('converts millisecond and second tokens', () => {
    expect(toSeconds('120ms')).toBe(0.12)
    expect(toSeconds(' 1.4s ')).toBe(1.4)
  })

  it('rejects values without a time unit', () => {
    expect(toSeconds('120')).toBeNull()
    expect(toSeconds('')).toBeNull()
  })
})

describe('parseEase', () => {
  it('extracts cubic-bezier control points', () => {
    expect(parseEase('cubic-bezier(0.16, 1, 0.3, 1)')).toEqual({ kind: 'bezier', points: '0.16,1,0.3,1' })
  })

  it('maps CSS keywords to their bezier curves', () => {
    expect(parseEase('ease-in')).toEqual({ kind: 'bezier', points: '0.42,0,1,1' })
    expect(parseEase('linear')).toEqual({ kind: 'linear' })
  })

  it('rejects malformed curves', () => {
    expect(parseEase('cubic-bezier(0.1, 1)')).toBeNull()
    expect(parseEase('steps(4)')).toBeNull()
  })
})

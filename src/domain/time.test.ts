import { describe, expect, it } from 'vitest'
import { daysSince, duration, formatSeconds, relativeTime } from './time'

const REF = Date.parse('2026-06-01T12:00:00Z')
const before = (seconds: number) => new Date(REF - seconds * 1000).toISOString()
const MIN = 60
const HOUR = 60 * MIN
const DAY = 24 * HOUR

describe('relativeTime', () => {
  it('shows a dash when there is no date', () => {
    expect(relativeTime(null, REF)).toBe('—')
    expect(relativeTime(undefined, REF)).toBe('—')
    expect(relativeTime('', REF)).toBe('—')
  })

  it('says now for the first 45 seconds and for future dates', () => {
    expect(relativeTime(before(44), REF)).toBe('ahora')
    expect(relativeTime(before(-3600), REF)).toBe('ahora')
  })

  it('never shows zero minutes between 45 and 60 seconds', () => {
    expect(relativeTime(before(45), REF)).toBe('hace 1m')
    expect(relativeTime(before(59), REF)).toBe('hace 1m')
  })

  it('switches unit at each boundary', () => {
    expect(relativeTime(before(59 * MIN), REF)).toBe('hace 59m')
    expect(relativeTime(before(HOUR), REF)).toBe('hace 1h')
    expect(relativeTime(before(23 * HOUR), REF)).toBe('hace 23h')
    expect(relativeTime(before(DAY), REF)).toBe('hace 1d')
    expect(relativeTime(before(29 * DAY), REF)).toBe('hace 29d')
    expect(relativeTime(before(30 * DAY), REF)).toBe('hace 1 mes')
    expect(relativeTime(before(330 * DAY), REF)).toBe('hace 11 meses')
    expect(relativeTime(before(362 * DAY), REF)).toBe('hace 1 año')
    expect(relativeTime(before(365 * DAY), REF)).toBe('hace 1 año')
    expect(relativeTime(before(800 * DAY), REF)).toBe('hace 2 años')
  })
})

describe('duration', () => {
  it('formats the elapsed time between two dates in its two largest units', () => {
    expect(duration(before(42), before(0))).toBe('42s')
    expect(duration(before(3 * MIN + 5), before(0))).toBe('3m 5s')
    expect(duration(before(2 * HOUR + 7 * MIN + 30), before(0))).toBe('2h 7m')
  })

  it('measures a running span against the reference time', () => {
    expect(duration(before(90), null, REF)).toBe('1m 30s')
  })

  it('shows a dash without a start and clamps negative spans to zero', () => {
    expect(duration(null, before(0))).toBe('—')
    expect(duration(before(0), before(10))).toBe('0s')
  })
})

it('counts fractional days since a date', () => {
  expect(daysSince(before(DAY), REF)).toBe(1)
  expect(daysSince(before(DAY / 2), REF)).toBe(0.5)
})

describe('formatSeconds', () => {
  it('formats a duration in seconds like run durations', () => {
    expect(formatSeconds(42)).toBe('42s')
    expect(formatSeconds(125.4)).toBe('2m 5s')
    expect(formatSeconds(3720)).toBe('1h 2m')
  })
})

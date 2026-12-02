import { describe, expect, it } from 'vitest'
import { actionsLimitOptions, estimateActionsRequestsPerHour, pollMinuteOptions } from './settings'

describe('settings domain helpers', () => {
  it('returns 4 presets for poll minutes and preserves a legacy saved value', () => {
    expect(pollMinuteOptions(5)).toHaveLength(4)
    expect(pollMinuteOptions(2).map((o) => o.value)).toEqual([1, 2, 5, 10, 30])
  })

  it('returns 4 presets for actions repo limit and preserves a legacy saved value', () => {
    expect(actionsLimitOptions(15)).toHaveLength(4)
    expect(actionsLimitOptions(10).map((o) => o.value)).toEqual([5, 10, 15, 25, 40])
  })

  it('estimates hourly Actions REST usage and flags >= 40% of hourly quota', () => {
    expect(estimateActionsRequestsPerHour(5, 15, 5000)).toEqual({ perHour: 180, high: false })
    expect(estimateActionsRequestsPerHour(1, 40, 5000)).toEqual({ perHour: 2400, high: true })
    expect(estimateActionsRequestsPerHour(5, 40, 5000)).toEqual({ perHour: 480, high: false })
    expect(estimateActionsRequestsPerHour(3, 100, 5000)).toEqual({ perHour: 2000, high: true })
    expect(estimateActionsRequestsPerHour(0, 10, 5000)).toEqual({ perHour: 600, high: false })
    expect(estimateActionsRequestsPerHour(5, -3, 5000)).toEqual({ perHour: 0, high: false })
    expect(estimateActionsRequestsPerHour(1, 40, 0)).toEqual({ perHour: 2400, high: false })
  })
})

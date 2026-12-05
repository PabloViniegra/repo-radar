import { describe, expect, it } from 'vitest'
import { isTooltipSide, placeTooltip, type AnchorRect } from './tooltip'

const viewport = { width: 800, height: 600 }
const tip = { width: 100, height: 24 }

function rect(left: number, top: number, width = 40, height = 20): AnchorRect {
  return { left, top, width, height, right: left + width, bottom: top + height }
}

describe('placeTooltip', () => {
  it('centres the tooltip above the anchor by default', () => {
    expect(placeTooltip(rect(300, 200), tip, viewport)).toEqual({ top: 170, left: 270, side: 'top' })
  })

  it('flips to the opposite side when the preferred one overflows', () => {
    expect(placeTooltip(rect(300, 10), tip, viewport).side).toBe('bottom')
    expect(placeTooltip(rect(740, 200), tip, viewport, 'right').side).toBe('left')
  })

  it('keeps the preferred side when neither side fits', () => {
    expect(placeTooltip(rect(300, 10, 40, 580), tip, viewport).side).toBe('top')
  })

  it('clamps the cross axis inside the viewport margin', () => {
    expect(placeTooltip(rect(0, 200), tip, viewport).left).toBe(8)
    expect(placeTooltip(rect(780, 200, 20), tip, viewport).left).toBe(692)
    expect(placeTooltip(rect(10, 590, 40, 10), tip, viewport, 'right').top).toBe(568)
  })
})

describe('isTooltipSide', () => {
  it('accepts only the four sides', () => {
    expect(isTooltipSide('right')).toBe(true)
    expect(isTooltipSide('toString')).toBe(false)
    expect(isTooltipSide(undefined)).toBe(false)
  })
})

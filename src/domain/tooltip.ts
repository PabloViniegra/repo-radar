export type TooltipSide = 'top' | 'bottom' | 'left' | 'right'

export interface AnchorRect {
  top: number
  left: number
  right: number
  bottom: number
  width: number
  height: number
}

export interface Size {
  width: number
  height: number
}

export interface TooltipPosition {
  top: number
  left: number
  side: TooltipSide
}

const GAP = 6
const MARGIN = 8

const OPPOSITE = { top: 'bottom', bottom: 'top', left: 'right', right: 'left' } as const satisfies Record<TooltipSide, TooltipSide>

export function isTooltipSide(value: string | undefined): value is TooltipSide {
  return value !== undefined && Object.prototype.hasOwnProperty.call(OPPOSITE, value)
}

function fits(side: TooltipSide, anchor: AnchorRect, tip: Size, viewport: Size): boolean {
  switch (side) {
    case 'top':
      return anchor.top - GAP - tip.height >= MARGIN
    case 'bottom':
      return anchor.bottom + GAP + tip.height <= viewport.height - MARGIN
    case 'left':
      return anchor.left - GAP - tip.width >= MARGIN
    case 'right':
      return anchor.right + GAP + tip.width <= viewport.width - MARGIN
  }
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), Math.max(min, max))
}

export function placeTooltip(anchor: AnchorRect, tip: Size, viewport: Size, preferred: TooltipSide = 'top'): TooltipPosition {
  const opposite = OPPOSITE[preferred]
  const side = fits(preferred, anchor, tip, viewport) || !fits(opposite, anchor, tip, viewport) ? preferred : opposite

  if (side === 'top' || side === 'bottom') {
    return {
      top: side === 'top' ? anchor.top - GAP - tip.height : anchor.bottom + GAP,
      left: clamp(anchor.left + anchor.width / 2 - tip.width / 2, MARGIN, viewport.width - MARGIN - tip.width),
      side,
    }
  }

  return {
    top: clamp(anchor.top + anchor.height / 2 - tip.height / 2, MARGIN, viewport.height - MARGIN - tip.height),
    left: side === 'left' ? anchor.left - GAP - tip.width : anchor.right + GAP,
    side,
  }
}

export interface ActiveTooltip {
  anchor: Element
  text: string
  side: TooltipSide
}

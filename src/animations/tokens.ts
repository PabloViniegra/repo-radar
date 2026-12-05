export type DurationToken = 'fast' | 'base' | 'slow' | 'exit' | 'pulse' | 'flash' | 'ping' | 'spin' | 'shimmer' | 'shimmer-stagger' | 'tooltip' | 'tooltip-delay'

export type EaseToken = 'ease-out' | 'exit-ease' | 'pulse-ease' | 'flash-ease' | 'ping-ease' | 'spin-ease' | 'shimmer-ease' | 'tooltip-ease'

export type ParsedEase = { kind: 'linear' } | { kind: 'bezier'; points: string }

const KEYWORD_BEZIERS = {
  ease: '0.25,0.1,0.25,1',
  'ease-in': '0.42,0,1,1',
  'ease-out': '0,0,0.58,1',
  'ease-in-out': '0.42,0,0.58,1',
} as const

function isKeyword(value: string): value is keyof typeof KEYWORD_BEZIERS {
  return value in KEYWORD_BEZIERS
}

export function toSeconds(value: string): number | null {
  const match = /^(\d*\.?\d+)(ms|s)$/.exec(value.trim())

  if (!match) return null
  const amount = Number(match[1])

  return match[2] === 'ms' ? amount / 1000 : amount
}

export function parseEase(value: string): ParsedEase | null {
  const css = value.trim()

  if (css === 'linear') return { kind: 'linear' }

  if (isKeyword(css)) return { kind: 'bezier', points: KEYWORD_BEZIERS[css] }
  const match = /^cubic-bezier\(([^)]*)\)$/.exec(css)

  if (!match) return null
  const points = match[1].split(',').map((part) => Number(part.trim()))

  if (points.length !== 4 || points.some((point) => Number.isNaN(point))) return null

  return { kind: 'bezier', points: points.join(',') }
}

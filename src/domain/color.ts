/**
 * Primer-style label rendering: tinted fill + border, text adjusted to reach
 * 4.5:1 against the surface (DESIGN.md › Colors › Labels).
 */

type RGB = [number, number, number]

function hexToRgb(hex: string): RGB {
  const h = hex.replace('#', '')
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h.padEnd(6, '0')

  const channel = (i: number) => parseInt(full.slice(i, i + 2), 16)

  return [channel(0), channel(2), channel(4)]
}

function luminance([r, g, b]: RGB): number {
  const lin = (c: number) => {
    const v = c / 255

    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
  }

  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)
}

function contrast(a: RGB, b: RGB): number {
  const [l1, l2] = [luminance(a), luminance(b)].sort((x, y) => y - x)

  return (l1 + 0.05) / (l2 + 0.05)
}

function mix(a: RGB, b: RGB, t: number): RGB {
  const lerp = (from: number, to: number) => Math.round(from + (to - from) * t)

  return [lerp(a[0], b[0]), lerp(a[1], b[1]), lerp(a[2], b[2])]
}

const SURFACE: Record<'dark' | 'light', RGB> = { dark: [17, 17, 17], light: [255, 255, 255] }

export function labelStyle(hex: string, theme: 'dark' | 'light') {
  const base = hexToRgb(hex)
  const surface = SURFACE[theme]
  const target: RGB = theme === 'dark' ? [255, 255, 255] : [0, 0, 0]
  let text = base

  for (let t = 0.1; contrast(text, surface) < 4.5 && t <= 1; t += 0.1) {
    text = mix(base, target, t)
  }

  const h = hex.replace('#', '')

  return {
    backgroundColor: `#${h}2E`,
    borderColor: `#${h}4D`,
    color: `rgb(${text.join(' ')})`,
  }
}

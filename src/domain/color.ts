const HEX = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i

/** GitHub label colour as a CSS value for the label swatch; null when the API value is not a hex colour. */
export function labelSwatch(color: string): string | null {
  const match = HEX.exec(color.trim())

  return match ? `#${match[1].toLowerCase()}` : null
}

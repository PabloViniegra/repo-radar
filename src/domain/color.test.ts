import { describe, expect, it } from 'vitest'
import { labelSwatch } from './color'

describe('labelSwatch', () => {
  it('normalises GitHub hex colours with or without a hash', () => {
    expect(labelSwatch('D73A4A')).toBe('#d73a4a')
    expect(labelSwatch('#fff')).toBe('#fff')
  })

  it('rejects values that are not hex colours', () => {
    expect(labelSwatch('red; background: url(x)')).toBeNull()
    expect(labelSwatch('')).toBeNull()
  })
})

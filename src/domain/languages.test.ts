import { describe, expect, it } from 'vitest'
import { languageIcon } from './languages'

describe('languageIcon', () => {
  it('maps GitHub linguist names to their official logo or a Phosphor glyph', () => {
    expect(languageIcon('TypeScript')).toBe('lang-typescript')
    expect(languageIcon('C++')).toBe('lang-cplusplus')
    expect(languageIcon('C#')).toBe('lang-csharp')
    expect(languageIcon('Jupyter Notebook')).toBe('lang-jupyter')
  })

  it('falls back to a generic code glyph for unmapped languages', () => {
    expect(languageIcon('Brainfuck')).toBe('lang-generic')
    expect(languageIcon('typescript')).toBe('lang-generic')
  })
})

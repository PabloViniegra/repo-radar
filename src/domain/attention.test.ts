import { describe, expect, it } from 'vitest'
import { attentionCounterState, type AttentionItem } from './attention'
import type { UiState } from './state'

const item = (id: string, state: UiState): AttentionItem => ({
  id, state, icon: 'dot', repo: 'o/r', title: '', detail: '', url: '', at: '2026-01-01T00:00:00Z', severity: 1,
})

describe('attentionCounterState', () => {
  it('is closed when any item is closed, even behind a pending one', () => {
    expect(attentionCounterState([item('a', 'pending'), item('b', 'closed')])).toBe('closed')
  })

  it('takes the first item state otherwise', () => {
    expect(attentionCounterState([item('a', 'pending'), item('b', 'draft')])).toBe('pending')
  })

  it('is undefined for an empty list', () => {
    expect(attentionCounterState([])).toBeUndefined()
  })
})

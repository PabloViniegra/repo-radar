import { describe, expect, it } from 'vitest'
import { isStoredEveSession } from './agent'
import { isAttentionSkeletonPatch } from './overview'
import { isSettingsPatch } from './settings'
import { isStringArray } from './snoozes'
import { isVisitChanges } from './visitChanges'

describe('persisted store type guards', () => {
  it('validates settings patches and rejects arrays or invalid field types', () => {
    expect(isSettingsPatch({ theme: 'dark', pollMinutes: 10, pinned: ['a/b'] })).toBe(true)
    expect(isSettingsPatch({})).toBe(true)
    expect(isSettingsPatch(['corrupt'])).toBe(false)
    expect(isSettingsPatch(null)).toBe(false)
    expect(isSettingsPatch({ theme: 'neon' })).toBe(false)
    expect(isSettingsPatch({ pollMinutes: Number.NaN })).toBe(false)
    expect(isSettingsPatch({ pinned: [123] })).toBe(false)
  })

  it('validates attention skeleton patches and rejects arrays or non-finite numbers', () => {
    expect(isAttentionSkeletonPatch({ rows: 4, height: 180 })).toBe(true)
    expect(isAttentionSkeletonPatch({})).toBe(true)
    expect(isAttentionSkeletonPatch(['corrupt'])).toBe(false)
    expect(isAttentionSkeletonPatch({ rows: '4' })).toBe(false)
    expect(isAttentionSkeletonPatch({ height: Number.POSITIVE_INFINITY })).toBe(false)
  })

  it('validates stored Eve sessions including required ClientSessionState fields', () => {
    expect(isStoredEveSession({ baseUrl: 'https://eve.example', session: { sessionId: 's1', streamIndex: 3 } })).toBe(true)
    expect(isStoredEveSession({ baseUrl: 'https://eve.example', session: { sessionId: 's1', streamIndex: 0, inbox: 'tok' } })).toBe(true)
    expect(isStoredEveSession(['corrupt'])).toBe(false)
    expect(isStoredEveSession({ baseUrl: 'https://eve.example', session: {} })).toBe(false)
    expect(isStoredEveSession({ baseUrl: 'https://eve.example', session: [] })).toBe(false)
    expect(isStoredEveSession({ baseUrl: 'https://eve.example', session: { sessionId: 's1', streamIndex: Number.NaN } })).toBe(false)
    expect(isStoredEveSession({ baseUrl: 'https://eve.example', session: { sessionId: 's1', streamIndex: 1, inbox: 42 } })).toBe(false)
  })

  it('validates snoozed key arrays', () => {
    expect(isStringArray(['repo:1', 'pr:2'])).toBe(true)
    expect(isStringArray([])).toBe(true)
    expect(isStringArray(['repo:1', 42])).toBe(false)
    expect(isStringArray({ length: 1 })).toBe(false)
  })

  it('validates persisted visit changes', () => {
    expect(isVisitChanges({ ci: [], reviewIds: null, events: [] })).toBe(true)
    expect(isVisitChanges({ ci: [], reviewIds: ['pr-1'], events: [] })).toBe(true)
    expect(isVisitChanges([])).toBe(false)
    expect(isVisitChanges({ ci: 'bad', reviewIds: null, events: [] })).toBe(false)
    expect(isVisitChanges({ ci: [], reviewIds: 'bad', events: [] })).toBe(false)
  })
})

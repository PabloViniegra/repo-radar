import { describe, expect, it } from 'vitest'
import { computePopoverPosition, findTypeaheadIndex, resolveListboxKey, stepListboxIndex } from './listbox'

describe('resolveListboxKey', () => {
  it('opens on ArrowDown, Home and End when closed', () => {
    expect(resolveListboxKey('ArrowDown', false, -1, 1, 3)).toEqual({ type: 'open', index: 1 })
    expect(resolveListboxKey('Home', false, -1, 1, 3)).toEqual({ type: 'open', index: 0 })
    expect(resolveListboxKey('End', false, -1, 1, 3)).toEqual({ type: 'open', index: 2 })
  })

  it('moves, selects and closes when open', () => {
    expect(resolveListboxKey('ArrowDown', true, 2, 0, 3)).toEqual({ type: 'move', index: 0 })
    expect(resolveListboxKey('Enter', true, 1, 0, 3)).toEqual({ type: 'select', index: 1 })
    expect(resolveListboxKey('Escape', true, 1, 0, 3)).toEqual({ type: 'close', preventDefault: true })
    expect(resolveListboxKey('Tab', true, 1, 0, 3)).toEqual({ type: 'close', preventDefault: false })
  })

  it('lets Space pass through when typeahead is active', () => {
    expect(resolveListboxKey(' ', false, -1, 0, 3, true)).toEqual({ type: 'none' })
    expect(resolveListboxKey(' ', true, 0, 0, 3, true)).toEqual({ type: 'none' })
  })
})

describe('stepListboxIndex', () => {
  it('returns -1 when list is empty', () => {
    expect(stepListboxIndex(0, 1, 0)).toBe(-1)
  })

  it('wraps around forward and backward', () => {
    expect(stepListboxIndex(2, 1, 3)).toBe(0)
    expect(stepListboxIndex(0, -1, 3)).toBe(2)
  })

  it('picks boundary when current index is out of range', () => {
    expect(stepListboxIndex(-1, 1, 4)).toBe(0)
    expect(stepListboxIndex(-1, -1, 4)).toBe(3)
  })
})

describe('findTypeaheadIndex', () => {
  const labels = ['Orden: Estado', 'Orden: Actividad', 'Orden: Nombre']

  it('matches case-insensitively from startIndex', () => {
    expect(findTypeaheadIndex(labels, 'orden: a', 0)).toBe(1)
    expect(findTypeaheadIndex(labels, 'ORDEN: N', 0)).toBe(2)
  })

  it('wraps around from startIndex', () => {
    expect(findTypeaheadIndex(['1 minuto', '2 minutos', '10 minutos'], '1', 1)).toBe(2)
    expect(findTypeaheadIndex(['1 minuto', '2 minutos', '10 minutos'], '1', 2)).toBe(2)
    expect(findTypeaheadIndex(['1 minuto', '2 minutos', '10 minutos'], '2', 2)).toBe(1)
  })

  it('returns -1 when nothing matches or query is empty', () => {
    expect(findTypeaheadIndex(labels, '', 0)).toBe(-1)
    expect(findTypeaheadIndex(labels, 'xyz', 0)).toBe(-1)
  })
})

describe('computePopoverPosition', () => {
  it('places popover below the trigger when space permits', () => {
    const pos = computePopoverPosition({ top: 100, bottom: 132, left: 40, right: 200, width: 160 }, 160, 120, 1280, 800)

    expect(pos.placement).toBe('bottom')
    expect(pos.top).toBe(136)
    expect(pos.left).toBe(40)
    expect(pos.minWidth).toBe(160)
  })

  it('flips above the trigger when space below is insufficient', () => {
    const pos = computePopoverPosition({ top: 720, bottom: 752, left: 40, right: 200, width: 160 }, 160, 160, 1280, 800)

    expect(pos.placement).toBe('top')
    expect(pos.top).toBe(556)
  })

  it('aligns to right edge of trigger when menu would overflow right viewport edge', () => {
    const pos = computePopoverPosition({ top: 100, bottom: 132, left: 1140, right: 1260, width: 120 }, 200, 100, 1280, 800)

    expect(pos.left).toBe(1060)
  })
})

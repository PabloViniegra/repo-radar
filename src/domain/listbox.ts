export interface TriggerRect {
  top: number
  bottom: number
  left: number
  right: number
  width: number
}

export interface PopoverPlacement {
  top: number
  left: number
  minWidth: number
  maxHeight: number
  placement: 'bottom' | 'top'
}

export type ListboxKeyAction =
  | { type: 'open'; index: number }
  | { type: 'move'; index: number }
  | { type: 'select'; index: number }
  | { type: 'close'; preventDefault: boolean }
  | { type: 'none' }

const POPOVER_GAP = 4
const VIEWPORT_MARGIN = 8
const MAX_POPOVER_HEIGHT = 280
const MIN_POPOVER_HEIGHT = 80

export function stepListboxIndex(current: number, delta: number, count: number): number {
  if (count <= 0) return -1

  if (current < 0 || current >= count) return delta >= 0 ? 0 : count - 1

  return (current + delta + count) % count
}

export function resolveListboxKey(
  key: string,
  open: boolean,
  activeIndex: number,
  selectedIndex: number,
  count: number,
  typing = false,
): ListboxKeyAction {
  if (count <= 0 || (typing && key === ' ')) return { type: 'none' }

  if (!open) {
    if (key === 'ArrowDown' || key === 'ArrowUp' || key === ' ' || key === 'Enter') {
      return { type: 'open', index: selectedIndex >= 0 ? selectedIndex : key === 'ArrowUp' ? count - 1 : 0 }
    }

    if (key === 'Home') return { type: 'open', index: 0 }

    if (key === 'End') return { type: 'open', index: count - 1 }

    return { type: 'none' }
  }

  if (key === 'ArrowDown' || key === 'ArrowUp') {
    return { type: 'move', index: stepListboxIndex(activeIndex, key === 'ArrowDown' ? 1 : -1, count) }
  }

  if (key === 'Home') return { type: 'move', index: 0 }

  if (key === 'End') return { type: 'move', index: count - 1 }

  if (key === 'Enter' || key === ' ') return { type: 'select', index: activeIndex }

  if (key === 'Escape') return { type: 'close', preventDefault: true }

  if (key === 'Tab') return { type: 'close', preventDefault: false }

  return { type: 'none' }
}

function normalizeLabel(value: string): string {
  return value.trim().toLowerCase()
}

export function findTypeaheadIndex(labels: readonly string[], query: string, startIndex: number): number {
  const needle = normalizeLabel(query)

  if (!needle || !labels.length) return -1

  const count = labels.length
  const base = ((startIndex % count) + count) % count

  for (let offset = 0; offset < count; offset++) {
    const index = (base + offset) % count

    if (normalizeLabel(labels[index]).startsWith(needle)) return index
  }

  return -1
}

export function computePopoverPosition(
  trigger: TriggerRect,
  menuWidth: number,
  menuHeight: number,
  viewportWidth: number,
  viewportHeight: number,
): PopoverPlacement {
  const spaceBelow = Math.max(0, viewportHeight - trigger.bottom - POPOVER_GAP - VIEWPORT_MARGIN)
  const spaceAbove = Math.max(0, trigger.top - POPOVER_GAP - VIEWPORT_MARGIN)
  const needed = Math.min(menuHeight, MAX_POPOVER_HEIGHT)
  const openAbove = spaceBelow < needed && spaceAbove > spaceBelow
  const available = openAbove ? spaceAbove : spaceBelow
  const maxHeight = Math.max(MIN_POPOVER_HEIGHT, Math.min(MAX_POPOVER_HEIGHT, available))
  const renderedHeight = Math.min(menuHeight, maxHeight)
  const top = openAbove ? Math.max(VIEWPORT_MARGIN, trigger.top - POPOVER_GAP - renderedHeight) : trigger.bottom + POPOVER_GAP

  const minWidth = trigger.width
  const effectiveWidth = Math.max(menuWidth, minWidth)
  const maxLeft = Math.max(VIEWPORT_MARGIN, viewportWidth - VIEWPORT_MARGIN - effectiveWidth)
  const preferredLeft = trigger.left + effectiveWidth <= viewportWidth - VIEWPORT_MARGIN ? trigger.left : trigger.right - effectiveWidth
  const left = Math.min(maxLeft, Math.max(VIEWPORT_MARGIN, preferredLeft))

  return {
    top,
    left,
    minWidth,
    maxHeight,
    placement: openAbove ? 'top' : 'bottom',
  }
}

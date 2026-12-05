import { shallowRef, type Directive } from 'vue'
import { duration } from '@/animations'
import { isTooltipSide, type ActiveTooltip, type TooltipSide } from '@/domain/tooltip'

export type TooltipValue = string | null | undefined

type Binding = { text: string; side: TooltipSide }

export const TOOLTIP_ID = 'app-tooltip'
export const activeTooltip = shallowRef<ActiveTooltip | null>(null)

const bindings = new WeakMap<HTMLElement, Binding>()
let pending: HTMLElement | null = null
let timer: ReturnType<typeof setTimeout> | undefined
let hiddenAt = Number.NEGATIVE_INFINITY

function normalise(value: TooltipValue, arg: string | undefined): Binding {
  return { text: value ?? '', side: isTooltipSide(arg) ? arg : 'top' }
}

function cancelPending() {
  clearTimeout(timer)
  pending = null
}

// An element whose aria-label already contains the text would otherwise announce it twice.
function describe(el: Element, text: string) {
  if (!el.hasAttribute('aria-describedby') && !el.getAttribute('aria-label')?.includes(text)) el.setAttribute('aria-describedby', TOOLTIP_ID)
}

function undescribe(el: Element) {
  if (el.getAttribute('aria-describedby') === TOOLTIP_ID) el.removeAttribute('aria-describedby')
}

function onKey(e: KeyboardEvent) {
  if (e.key === 'Escape') hide()
}

function show(el: HTMLElement) {
  cancelPending()
  const binding = bindings.get(el)

  if (!binding?.text || !el.isConnected) return

  const previous = activeTooltip.value

  if (previous && previous.anchor !== el) undescribe(previous.anchor)
  describe(el, binding.text)
  activeTooltip.value = { anchor: el, ...binding }
  document.addEventListener('keydown', onKey, true)
  window.addEventListener('scroll', hide, true)
}

function hide() {
  cancelPending()
  const current = activeTooltip.value

  if (!current) return
  undescribe(current.anchor)
  activeTooltip.value = null
  hiddenAt = performance.now()
  document.removeEventListener('keydown', onKey, true)
  window.removeEventListener('scroll', hide, true)
}

function hideFor(el: HTMLElement) {
  if (pending === el) cancelPending()

  if (activeTooltip.value?.anchor === el) hide()
}

// Moving between triggers right after a tooltip closes skips the delay, so scanning a row stays fluid.
function schedule(el: HTMLElement) {
  const delay = duration('tooltip-delay') * 1000

  if (activeTooltip.value || performance.now() - hiddenAt < delay) return show(el)
  cancelPending()
  pending = el
  timer = setTimeout(() => show(el), delay)
}

function onEnter(e: PointerEvent) {
  if (e.pointerType !== 'touch' && e.currentTarget instanceof HTMLElement) schedule(e.currentTarget)
}

function onFocus(e: FocusEvent) {
  const el = e.currentTarget

  if (el instanceof HTMLElement && el.matches(':focus-visible')) show(el)
}

function onLeave(e: Event) {
  if (e.currentTarget instanceof HTMLElement) hideFor(e.currentTarget)
}

const LEAVE_EVENTS = ['pointerleave', 'pointerdown', 'blur'] as const

export const vTooltip: Directive<HTMLElement, TooltipValue> = {
  mounted(el, { value, arg }) {
    bindings.set(el, normalise(value, arg))
    el.addEventListener('pointerenter', onEnter)
    el.addEventListener('focus', onFocus)

    for (const type of LEAVE_EVENTS) el.addEventListener(type, onLeave)
  },
  updated(el, { value, arg }) {
    const binding = normalise(value, arg)
    bindings.set(el, binding)

    if (activeTooltip.value?.anchor !== el) return

    if (binding.text) activeTooltip.value = { anchor: el, ...binding }
    else hide()
  },
  beforeUnmount(el) {
    hideFor(el)
    el.removeEventListener('pointerenter', onEnter)
    el.removeEventListener('focus', onFocus)

    for (const type of LEAVE_EVENTS) el.removeEventListener(type, onLeave)
    bindings.delete(el)
  },
}

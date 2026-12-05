import { gsap } from 'gsap'
import { CustomEase } from 'gsap/CustomEase'
import type { Directive, TransitionProps } from 'vue'
import { parseEase, toSeconds, type DurationToken, type EaseToken } from './tokens'
import { remainingTurn } from './turn'

gsap.registerPlugin(CustomEase)

export const REDUCED_MOTION = '(prefers-reduced-motion: reduce)'
export const FULL_MOTION = '(prefers-reduced-motion: no-preference)'

type Ease = string | gsap.EaseFunction

type Preset = (el: Element) => gsap.core.Animation

const durations = new Map<DurationToken, number>()
const eases = new Map<EaseToken, Ease>()
const running = new WeakMap<Element, gsap.core.Animation>()

function cssVar(name: string, el: Element = document.documentElement): string {
  return getComputedStyle(el).getPropertyValue(name)
}

export function duration(token: DurationToken): number {
  let seconds = durations.get(token)

  if (seconds === undefined) {
    seconds = toSeconds(cssVar(`--motion-${token}`)) ?? 0
    durations.set(token, seconds)
  }

  return seconds
}

export function ease(token: EaseToken): Ease {
  let value = eases.get(token)

  if (value === undefined) {
    const parsed = parseEase(cssVar(`--motion-${token}`))

    if (!parsed) value = 'power2.out'
    else value = parsed.kind === 'linear' ? 'none' : CustomEase.create(`motion-${token}`, parsed.points)
    eases.set(token, value)
  }

  return value
}

export function prefersReducedMotion(): boolean {
  return window.matchMedia(REDUCED_MOTION).matches
}

export function pulse(target: gsap.TweenTarget): gsap.core.Tween {
  return gsap.to(target, { opacity: 0.4, duration: duration('pulse') / 2, ease: ease('pulse-ease'), repeat: -1, yoyo: true })
}

export function spin(target: gsap.TweenTarget): gsap.core.Tween {
  return gsap.to(target, { rotation: '+=360', transformOrigin: '50% 50%', duration: duration('spin'), ease: ease('spin-ease'), repeat: -1, overwrite: true })
}

export function settleSpin(target: Element, instant = false): gsap.core.Tween | undefined {
  const rotation = Number(gsap.getProperty(target, 'rotation'))
  const remaining = remainingTurn(rotation)

  if (instant || remaining === 0) {
    gsap.killTweensOf(target)
    gsap.set(target, { clearProps: 'transform' })

    return
  }

  return gsap.to(target, {
    rotation: rotation + remaining,
    duration: (duration('spin') * remaining) / 360,
    ease: ease('spin-ease'),
    overwrite: true,
    clearProps: 'transform',
  })
}

export function shimmer(target: gsap.TweenTarget, delay = 0): gsap.core.Tween {
  return gsap.fromTo(target, { x: 0, xPercent: -100 }, { xPercent: 100, duration: duration('shimmer'), ease: ease('shimmer-ease'), repeat: -1, delay })
}

export function ping(target: gsap.TweenTarget): gsap.core.Tween {
  return gsap.fromTo(
    target,
    { opacity: 0.7, scale: 1 },
    { opacity: 0, scale: 2.6, duration: duration('ping'), ease: ease('ping-ease'), clearProps: 'opacity,transform' },
  )
}

export function flash(el: Element): gsap.core.Tween {
  // The row's CSS background-color transition would otherwise smooth every GSAP frame.
  gsap.set(el, { transition: 'none' })

  return gsap.fromTo(
    el,
    { backgroundColor: cssVar('--color-surface-raised', el) },
    { backgroundColor: 'transparent', duration: duration('flash'), ease: ease('flash-ease'), clearProps: 'backgroundColor,transition' },
  )
}

export function dialogIn(backdrop: Element): gsap.core.Timeline {
  const timeline = gsap.timeline({ defaults: { duration: duration('slow'), ease: ease('ease-out') } })
  // opacity, not autoAlpha: visibility:hidden would block focusing the dialog's input on open.
  timeline.fromTo(backdrop, { opacity: 0 }, { opacity: 1, clearProps: 'opacity' })

  if (backdrop.firstElementChild) {
    timeline.fromTo(backdrop.firstElementChild, { scale: 0.98 }, { scale: 1, clearProps: 'transform' }, 0)
  }

  return timeline
}

export function popoverIn(target: gsap.TweenTarget): gsap.core.Tween {
  return gsap.fromTo(
    target,
    { opacity: 0, scale: 0.98, y: -4 },
    { opacity: 1, scale: 1, y: 0, duration: duration('base'), ease: ease('ease-out'), clearProps: 'opacity,transform' },
  )
}

export function tooltipIn(target: gsap.TweenTarget): gsap.core.Tween {
  return gsap.fromTo(
    target,
    { opacity: 0, scale: 0.96 },
    { opacity: 1, scale: 1, duration: duration('tooltip'), ease: ease('tooltip-ease'), clearProps: 'opacity,transform' },
  )
}

export function rollIn(target: gsap.TweenTarget, direction: 1 | -1): gsap.core.Tween {
  return gsap.fromTo(
    target,
    { yPercent: 100 * direction, opacity: 0 },
    { yPercent: 0, opacity: 1, duration: duration('base'), ease: ease('ease-out'), clearProps: 'opacity,transform' },
  )
}

export function rollOut(target: gsap.TweenTarget, direction: 1 | -1): gsap.core.Tween {
  return gsap.to(target, { yPercent: -100 * direction, opacity: 0, duration: duration('exit'), ease: ease('exit-ease') })
}

export function growIn(targets: gsap.TweenTarget): gsap.core.Tween {
  return gsap.fromTo(
    targets,
    { scaleY: 0 },
    { scaleY: 1, transformOrigin: '50% 100%', duration: duration('slow'), ease: ease('ease-out'), clearProps: 'transform' },
  )
}

export function killAnimations(target: gsap.TweenTarget) {
  gsap.killTweensOf(target)
}

export function slideTo(target: gsap.TweenTarget, x: number, instant = false): gsap.core.Tween {
  const seconds = instant || prefersReducedMotion() ? 0 : duration('fast')

  return gsap.to(target, { x, duration: seconds, ease: ease('ease-out'), overwrite: true })
}

export function slideThumb(target: gsap.TweenTarget, x: number, width: number, instant = false): gsap.core.Tween {
  const seconds = instant || prefersReducedMotion() ? 0 : duration('base')

  return gsap.to(target, { x, width, duration: seconds, ease: ease('ease-out'), overwrite: true })
}

export function arcTo(target: gsap.TweenTarget, offset: number, instant = false): gsap.core.Tween {
  const seconds = instant || prefersReducedMotion() ? 0 : duration('base')

  return gsap.to(target, { strokeDashoffset: offset, duration: seconds, ease: ease('ease-out'), overwrite: true })
}

export function fadeOut(target: gsap.TweenTarget): gsap.core.Tween {
  return gsap.to(target, { autoAlpha: 0, duration: duration('exit'), ease: ease('exit-ease') })
}

function play(preset: Preset, el: Element, done: () => void) {
  running.get(el)?.kill()

  if (prefersReducedMotion()) return done()
  const animation = preset(el)
  animation.eventCallback('onComplete', done)
  running.set(el, animation)
}

function stop(el: Element) {
  running.get(el)?.kill()
  running.delete(el)
}

export function transitionHooks(enter: Preset, leave: Preset): TransitionProps {
  return {
    css: false,
    onEnter: (el, done) => play(enter, el, done),
    onLeave: (el, done) => play(leave, el, done),
    onEnterCancelled: stop,
    onLeaveCancelled: stop,
  }
}

function flashUnlessReduced(el: HTMLElement) {
  if (!prefersReducedMotion()) flash(el)
}

export const vFlash: Directive<HTMLElement, boolean> = {
  mounted(el, { value }) {
    if (value) flashUnlessReduced(el)
  },
  updated(el, { value, oldValue }) {
    if (value && !oldValue) flashUnlessReduced(el)
  },
  beforeUnmount(el) {
    gsap.killTweensOf(el)
  },
}

const pressed = new WeakSet<HTMLElement>()

function pressDown(e: PointerEvent) {
  const el = e.currentTarget

  if (!(el instanceof HTMLElement) || e.button !== 0 || el.matches(':disabled') || prefersReducedMotion()) return
  pressed.add(el)
  gsap.to(el, { scale: 0.98, duration: duration('fast'), ease: ease('ease-out'), overwrite: true })
}

function pressUp(e: PointerEvent) {
  const el = e.currentTarget

  if (!(el instanceof HTMLElement) || !pressed.delete(el)) return
  gsap.to(el, { scale: 1, duration: duration('fast'), ease: ease('ease-out'), overwrite: true, clearProps: 'transform' })
}

const RELEASE_EVENTS = ['pointerup', 'pointerleave', 'pointercancel'] as const

export const vPress: Directive<HTMLElement> = {
  mounted(el) {
    el.addEventListener('pointerdown', pressDown)

    for (const type of RELEASE_EVENTS) el.addEventListener(type, pressUp)
  },
  beforeUnmount(el) {
    el.removeEventListener('pointerdown', pressDown)

    for (const type of RELEASE_EVENTS) el.removeEventListener(type, pressUp)
    pressed.delete(el)
    gsap.killTweensOf(el)
  },
}

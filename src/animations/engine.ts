import { gsap } from 'gsap'
import { CustomEase } from 'gsap/CustomEase'
import type { Directive, TransitionProps } from 'vue'
import { parseEase, toSeconds, type DurationToken, type EaseToken } from './tokens'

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
  return gsap.to(target, { rotation: 360, transformOrigin: '50% 50%', duration: duration('spin'), ease: ease('spin-ease'), repeat: -1 })
}

export function shimmer(target: gsap.TweenTarget): gsap.core.Tween {
  return gsap.fromTo(
    target,
    { backgroundPosition: '200% 0' },
    { backgroundPosition: '-200% 0', duration: duration('shimmer'), ease: ease('shimmer-ease'), repeat: -1 },
  )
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
    { backgroundColor: cssVar('--color-surface-muted', el) },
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

export function killAnimations(target: gsap.TweenTarget) {
  gsap.killTweensOf(target)
}

export function slideTo(target: gsap.TweenTarget, x: number, instant = false): gsap.core.Tween {
  const seconds = instant || prefersReducedMotion() ? 0 : duration('fast')

  return gsap.to(target, { x, duration: seconds, ease: ease('ease-out'), overwrite: true })
}

export function fadeOut(target: gsap.TweenTarget): gsap.core.Tween {
  return gsap.to(target, { autoAlpha: 0, duration: duration('exit'), ease: ease('exit-ease') })
}

export function drawerIn(panel: Element): gsap.core.Tween {
  return gsap.fromTo(
    panel,
    { x: 24, opacity: 0 },
    { x: 0, opacity: 1, duration: duration('base'), ease: ease('ease-out'), clearProps: 'transform,opacity' },
  )
}

export function drawerOut(panel: Element): gsap.core.Tween {
  return gsap.to(panel, { x: 24, opacity: 0, duration: duration('exit'), ease: ease('exit-ease') })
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

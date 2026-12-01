import { gsap } from 'gsap'
import { onBeforeUnmount, watch, type Ref, type WatchSource } from 'vue'
import { FULL_MOTION, REDUCED_MOTION } from './engine'

export type AnimationSetup = (el: HTMLElement, reduced: boolean) => void

export function useAnimation<T>(scope: Readonly<Ref<HTMLElement | null>>, setup: AnimationSetup, source?: WatchSource<T>) {
  let media: gsap.MatchMedia | undefined

  function start() {
    media?.revert()
    media = undefined
    const el = scope.value

    if (!el) return
    media = gsap.matchMedia()
    media.add({ reduced: REDUCED_MOTION, full: FULL_MOTION }, (context) => setup(el, Boolean(context.conditions?.reduced)), el)
  }

  watch(source ? [scope, source] : scope, start, { flush: 'post' })
  onBeforeUnmount(() => media?.revert())
}

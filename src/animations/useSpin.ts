import { onBeforeUnmount, ref, toValue, watch, type MaybeRefOrGetter, type Ref } from 'vue'
import { REDUCED_MOTION, killAnimations, settleSpin, spin } from './engine'

// Unlike useAnimation, stopping finishes the current turn instead of reverting, so the icon never snaps back mid-rotation.
// The spinning element itself is the scope: swapping it (e.g. a keyed icon) must kill the old element's endless tween.
export function useSpin(scope: Readonly<Ref<HTMLElement | null>>, active: MaybeRefOrGetter<boolean>) {
  const media = window.matchMedia(REDUCED_MOTION)
  const reduced = ref(media.matches)

  function onMediaChange(e: MediaQueryListEvent) {
    reduced.value = e.matches
  }

  media.addEventListener('change', onMediaChange)

  watch(
    [scope, () => toValue(active), reduced],
    ([el, on, isReduced], [previous]) => {
      if (previous && previous !== el) killAnimations(previous)

      if (!el) return

      if (on && !isReduced) spin(el)
      else settleSpin(el, isReduced)
    },
    { flush: 'post' },
  )

  onBeforeUnmount(() => {
    media.removeEventListener('change', onMediaChange)

    if (scope.value) killAnimations(scope.value)
  })
}

import { computed, watch, type WritableComputedRef } from 'vue'
import { useRoute, useRouter } from 'vue-router'

export function useRouteTab<T extends string>(
  tabs: readonly T[],
  fallback: () => T,
  ready?: () => boolean,
): WritableComputedRef<T> {
  const route = useRoute()
  const router = useRouter()
  const fromQuery = () => tabs.find((t) => t === route.query.tab)

  const tab = computed({
    get: () => fromQuery() ?? fallback(),
    set: (value) => {
      void router.replace({ query: { ...route.query, tab: value } })
    },
  })

  // A data-driven default is fixed in the URL once data arrives, so later syncs don't switch tabs under the user.
  if (ready) {
    watch(
      ready,
      (isReady) => {
        if (isReady && !fromQuery()) tab.value = fallback()
      },
      { immediate: true },
    )
  }

  return tab
}

import { readonly, ref, type Ref } from 'vue'

const TICK_MS = 30_000
const now = ref(Date.now())
let timer: ReturnType<typeof setInterval> | null = null

// One app-wide clock so relative times stay fresh without per-row timers.
export function useNow(): Readonly<Ref<number>> {
  timer ??= setInterval(() => (now.value = Date.now()), TICK_MS)

  return readonly(now)
}

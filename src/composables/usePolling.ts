import { onBeforeUnmount, onMounted, watch } from 'vue'
import { useDashboardStore } from '@/stores/dashboard'
import { useSettingsStore } from '@/stores/settings'

const FOCUS_REFRESH_AFTER_MS = 60_000

/** Sync now, then every `pollMinutes`, on window focus (if stale) and when back online. */
export function usePolling(): void {
  const dashboard = useDashboardStore()
  const settings = useSettingsStore()
  let timer: ReturnType<typeof setInterval> | null = null

  const restart = () => {
    if (timer) clearInterval(timer)
    timer = setInterval(() => dashboard.sync(), Math.max(1, settings.pollMinutes) * 60_000)
  }

  const onFocus = () => {
    const last = dashboard.lastSyncedAt ? new Date(dashboard.lastSyncedAt).getTime() : 0

    if (Date.now() - last > FOCUS_REFRESH_AFTER_MS) dashboard.sync()
  }

  const onOnline = () => dashboard.sync()

  onMounted(() => {
    dashboard.sync()
    restart()
    window.addEventListener('focus', onFocus)
    window.addEventListener('online', onOnline)
  })

  watch(() => settings.pollMinutes, restart)

  onBeforeUnmount(() => {
    if (timer) clearInterval(timer)
    window.removeEventListener('focus', onFocus)
    window.removeEventListener('online', onOnline)
  })
}

import { computed, watch } from 'vue'
import { trayStatus } from '@/domain/tray'
import { setTrayStatus } from '@/platform/tauri'
import type { Dashboard } from '@/queries/useDashboard'

export function useTrayStatus(dashboard: Dashboard): void {
  const status = computed(() =>
    trayStatus({
      items: dashboard.attention,
      loaded: dashboard.loaded,
      incomplete: dashboard.overviewIncomplete || !!dashboard.insightsError,
      securityChecked: dashboard.securityChecked,
      staleSince: dashboard.snapshotError ? dashboard.lastSyncedAt : null,
    }),
  )

  // The tooltip spells out the count, so it alone decides whether the native tray needs an update.
  watch(() => status.value.tooltip, () => setTrayStatus(status.value), { immediate: true })
}

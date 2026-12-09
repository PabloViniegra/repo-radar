import { computed } from 'vue'
import { useNow } from '@/composables/useNow'
import { absoluteTime, clockTime, relativeTime } from '@/domain/time'
import { useDashboard } from '@/queries/useDashboard'
import { useSettingsStore } from '@/stores/settings'

export function useSyncStatus() {
  const now = useNow()
  const dashboard = useDashboard()
  const settings = useSettingsStore()

  const failed = computed(() => !!dashboard.error)
  const offline = computed(() => dashboard.error?.kind === 'offline')

  const text = computed(() => {
    void now.value // re-render as time passes

    const when = dashboard.lastSyncedAt ? relativeTime(dashboard.lastSyncedAt) : 'Sin sincronizar'

    const err = dashboard.error

    if (!err) return dashboard.syncing ? (dashboard.lastSyncedAt ? `${when} · sincronizando` : 'Sincronizando…') : when

    if (err.kind === 'rate-limit') return err.resetAt ? `Límite alcanzado · hasta ${clockTime(err.resetAt)}` : 'Límite alcanzado'

    return `${err.kind === 'offline' ? 'Sin conexión' : 'Error al sincronizar'} · ${dashboard.syncing ? 'reintentando' : when}`
  })

  // Excludes the relative time so screen readers are not re-notified every minute.
  const announcement = computed(() => {
    const err = dashboard.error

    if (!err) return ''

    if (err.kind === 'rate-limit') return err.resetAt ? `Límite de la API alcanzado hasta las ${clockTime(err.resetAt)}` : 'Límite de la API alcanzado'

    return err.kind === 'offline' ? 'Sin conexión' : 'Error al sincronizar'
  })

  const tooltip = computed(() => {
    const parts: string[] = []

    if (dashboard.error) {
      parts.push(
        dashboard.error.kind === 'rate-limit' && dashboard.error.resetAt
          ? `Límite de la API alcanzado, se reinicia a las ${clockTime(dashboard.error.resetAt)}`
          : dashboard.error.message,
      )
    }

    if (dashboard.lastSyncedAt) parts.push(`Repositorios y actividad: ${absoluteTime(dashboard.lastSyncedAt)}`)

    if (dashboard.runsSyncedAt) parts.push(`Actions: ${absoluteTime(dashboard.runsSyncedAt)}`)

    if (dashboard.rateLimit) parts.push(`API: ${dashboard.rateLimit.remaining}/${dashboard.rateLimit.limit} restantes`)

    if (settings.characterShortcuts) parts.push('Pulsa R para actualizar')

    return parts.join('\n')
  })

  return { failed, offline, text, tooltip, announcement }
}

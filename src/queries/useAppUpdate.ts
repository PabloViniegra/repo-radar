import { computed, ref, watch } from 'vue'
import { useMutation, useQuery } from '@tanstack/vue-query'
import { checkForUpdate, notify, type DownloadProgress } from '@/platform/tauri'
import { appKeys } from './keys'

const CHECK_INTERVAL_MS = 6 * 60 * 60_000

export function useAppUpdate() {
  const progress = ref<DownloadProgress | null>(null)

  const query = useQuery({
    queryKey: appKeys.update(),
    queryFn: checkForUpdate,
    staleTime: CHECK_INTERVAL_MS,
    refetchInterval: CHECK_INTERVAL_MS,
    refetchIntervalInBackground: true,
    retry: false,
  })

  const mutation = useMutation({
    mutationFn: async () => {
      const update = query.data.value

      if (!update) return
      progress.value = { downloaded: 0, total: null }
      await update.install((next) => {
        progress.value = next
      })
    },
    onError: (err) => {
      progress.value = null
      console.error('[updater]', err)
    },
  })

  const version = computed(() => query.data.value?.version ?? null)

  const percent = computed(() => {
    const p = progress.value

    if (!p?.total) return null

    return Math.min(100, Math.round((p.downloaded / p.total) * 100))
  })

  watch(version, (next) => {
    if (next) void notify(`Repo Radar ${next} disponible`, 'Pulsa «Actualizar» en la barra superior para instalarla.')
  })

  return {
    version,
    installing: mutation.isPending,
    failed: mutation.isError,
    percent,
    install: () => mutation.mutate(),
  }
}

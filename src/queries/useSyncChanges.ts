import { watch } from 'vue'
import { changeNotifications, diffSync } from '@/domain/changes'
import { filterBotPrs } from '@/domain/prs'
import { notify } from '@/platform/tauri'
import { useChangesStore } from '@/stores/changes'
import { useSettingsStore } from '@/stores/settings'
import { useDashboardQuery } from './github'

export function useSyncChanges(): void {
  const settings = useSettingsStore()
  const changes = useChangesStore()
  const { data } = useDashboardQuery()

  watch(data, (next, prev) => {
    if (!next || !prev) return

    const diff = diffSync(
      { ...prev, reviewRequested: filterBotPrs(prev.reviewRequested, settings.showBotPrs) },
      { ...next, reviewRequested: filterBotPrs(next.reviewRequested, settings.showBotPrs) },
    )

    changes.flash(diff.changedIds)

    if (!settings.notifications) return

    for (const note of changeNotifications(diff)) notify(note.title, note.body)
  })
}

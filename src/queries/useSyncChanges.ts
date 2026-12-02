import { onScopeDispose, watch } from 'vue'
import { changeNotifications, diffSync } from '@/domain/changes'
import { filterBotPrs } from '@/domain/prs'
import type { PullRequest } from '@/domain/types'
import { notify } from '@/platform/tauri'
import { useChangesStore } from '@/stores/changes'
import { useSettingsStore } from '@/stores/settings'
import { useVisitChangesStore } from '@/stores/visitChanges'
import { useDashboardQuery } from './github'

export function useSyncChanges(): void {
  const settings = useSettingsStore()
  const changes = useChangesStore()
  const visit = useVisitChangesStore()
  const { data, dataUpdatedAt } = useDashboardQuery()
  let lastReviews: PullRequest[] | null = null

  watch(data, (next, prev) => {
    if (!next) return

    visit.observe(next, new Date(dataUpdatedAt.value).toISOString())

    const previousReviews = lastReviews

    lastReviews = next.reviewRequested ?? previousReviews

    if (!prev) return

    const diff = diffSync(
      { ...prev, reviewRequested: filterBotPrs(previousReviews ?? lastReviews ?? [], settings.showBotPrs) },
      { ...next, reviewRequested: filterBotPrs(lastReviews ?? [], settings.showBotPrs) },
    )

    changes.flash(diff.changedIds)

    if (!settings.notifications) return

    for (const note of changeNotifications(diff)) notify(note.title, note.body)
  }, { immediate: true })

  onScopeDispose(visit.reset)
}

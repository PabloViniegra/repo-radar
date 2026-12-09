import { computed, onScopeDispose, watch } from 'vue'
import { changeNotifications, diffSync, observeReviews } from '@/domain/changes'
import { newlyUrgentFindings, securityFindings, securityText, type SecurityFinding } from '@/domain/health'
import { filterBotPrs } from '@/domain/prs'
import { notify } from '@/platform/tauri'
import { useChangesStore } from '@/stores/changes'
import { useSettingsStore } from '@/stores/settings'
import { useVisitChangesStore } from '@/stores/visitChanges'
import { useDashboardQuery, useRepoInsightsQuery } from './github'

export function useSyncChanges(): void {
  const settings = useSettingsStore()
  const changes = useChangesStore()
  const visit = useVisitChangesStore()
  const { data, dataUpdatedAt } = useDashboardQuery()
  const insights = useRepoInsightsQuery(computed(() => data.value?.repos))
  let reviewIds: string[] | null = null

  watch(data, (next, prev) => {
    if (!next) return

    visit.observe(next, next.fetchedAt ?? new Date(dataUpdatedAt.value).toISOString())
    const reviews = observeReviews(reviewIds, next)
    reviewIds = reviews.ids

    if (!prev) return

    const diff = diffSync(prev.repos, next.repos, filterBotPrs(reviews.added, settings.showBotPrs))

    changes.flash(diff.changedIds)

    if (!settings.notifications) return

    for (const note of changeNotifications(diff)) notify(note.title, note.body)
  }, { immediate: true })

  // The insights key changes with the repo set, so data passes through undefined; compare against the last real findings.
  let lastFindings: SecurityFinding[] | undefined

  watch(insights.data, (next) => {
    if (!next) return
    const prev = lastFindings

    lastFindings = securityFindings(next)

    if (!prev || !settings.notifications) return

    for (const finding of newlyUrgentFindings(prev, lastFindings)) {
      notify(finding.secretAlerts ? 'Secreto expuesto' : 'Alerta de seguridad', `${finding.nameWithOwner} · ${securityText(finding)}`)
    }
  })

  onScopeDispose(visit.reset)
}

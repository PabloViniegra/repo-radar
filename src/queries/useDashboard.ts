import { computed, inject, provide, reactive, watch, type InjectionKey } from 'vue'
import { useQueryClient } from '@tanstack/vue-query'
import { toSyncError } from '@/services/github/client'
import type { DashboardCoverage, Issue, PullRequest, Repo, RepoInsight, SyncError, WorkflowRun } from '@/domain/types'
import { overviewScopes } from '@/domain/coverage'
import { isFailing, repoHealth } from '@/domain/state'
import { describeSyncError } from '@/domain/errors'
import { applySnoozes, buildAttention, clearAttention as resolveClearAttention } from '@/domain/attention'
import { filterBotPrs } from '@/domain/prs'
import { activeRuns as selectActiveRuns, failingRuns as selectFailingRuns, recentRuns as selectRecentRuns } from '@/domain/runs'
import { workflowInsights as buildWorkflowInsights } from '@/domain/ciInsights'
import { securityFindings as buildSecurityFindings, unreadableSecurityRepos } from '@/domain/health'
import { sortRepos as sortRepoList, visibleRepos as filterVisible, type RepoSort } from '@/domain/repos'
import { useNow } from '@/composables/useNow'
import { useAuthStore } from '@/stores/auth'
import { useChangesStore } from '@/stores/changes'
import { useSettingsStore } from '@/stores/settings'
import { useSnoozesStore } from '@/stores/snoozes'
import { clearCache } from './cache'
import { useDashboardQuery, useRepoInsightsQuery, useSecondaryIssuesQuery, useWorkflowRunsQuery } from './github'
import { githubKeys, isRepoInsightsKey } from './keys'

const NO_REPOS: Repo[] = []
const NO_PRS: PullRequest[] = []
const NO_ISSUES: Issue[] = []
const NO_RUNS: WorkflowRun[] = []
const NO_INSIGHTS: RepoInsight[] = []

function createDashboard() {
  const auth = useAuthStore()
  const settings = useSettingsStore()
  const changes = useChangesStore()
  const snoozes = useSnoozesStore()
  const queryClient = useQueryClient()
  const now = useNow()

  // Synchronous and ahead of the queries, so their observers cannot rehydrate from the previous account's cache.
  watch(
    () => auth.status,
    (status) => {
      if (status === 'signed-out') {
        clearCache()
        queryClient.removeQueries({ queryKey: githubKeys.all })
      }
    },
    { flush: 'sync' },
  )

  const dashboardQuery = useDashboardQuery()
  const secondaryIssuesQuery = useSecondaryIssuesQuery()
  const snapshot = dashboardQuery.data

  const repos = computed(() => snapshot.value?.repos ?? NO_REPOS)
  const runsQuery = useWorkflowRunsQuery(computed(() => snapshot.value?.repos))
  const insightsQuery = useRepoInsightsQuery(computed(() => snapshot.value?.repos))

  const viewer = computed(() => snapshot.value?.viewer ?? null)
  const reviewRequested = computed(() => snapshot.value?.reviewRequested ?? NO_PRS)
  const myPrs = computed(() => snapshot.value?.myPrs ?? NO_PRS)
  const assignedPrs = computed(() => snapshot.value?.assignedPrs ?? NO_PRS)
  const assignedIssues = computed(() => snapshot.value?.assignedIssues ?? NO_ISSUES)
  const myIssues = computed(() => secondaryIssuesQuery.data.value?.myIssues ?? NO_ISSUES)
  const repoIssues = computed(() => secondaryIssuesQuery.data.value?.repoIssues ?? NO_ISSUES)
  const runs = computed(() => runsQuery.data.value?.runs ?? NO_RUNS)
  const repoInsights = computed(() => insightsQuery.data.value ?? NO_INSIGHTS)
  const insightsLoaded = computed(() => insightsQuery.data.value !== undefined)
  // Placeholder data belongs to the previous repo set, so it cannot vouch for repos that were just added.
  const securityChecked = computed(() => insightsLoaded.value && !insightsQuery.isPlaceholderData.value)
  const rateLimit = computed(() => snapshot.value?.rateLimit ?? runsQuery.data.value?.rateLimit ?? null)

  const loaded = computed(() => snapshot.value !== undefined)
  const secondaryIssuesLoaded = computed(() => secondaryIssuesQuery.data.value !== undefined)
  const runsLoaded = computed(() => runsQuery.data.value !== undefined)
  const runsCoverage = computed(() => runsQuery.data.value?.coverage)

  const coverage = computed<DashboardCoverage>(() => {
    const data = snapshot.value
    const base = data?.reviewRequested === null ? { ...data.coverage, reviewRequested: 'incomplete' as const } : data?.coverage ?? {}

    return { ...base, ...secondaryIssuesQuery.data.value?.coverage }
  })

  const overviewIncomplete = computed(() => overviewScopes.some((scope) => coverage.value[scope]))
  const personalPrsIncomplete = computed(() => !!(coverage.value.myPrs || coverage.value.assignedPrs))
  const runsUpdating = computed(() => runsQuery.isFetching.value)
  const runsPrevious = computed(() => runsQuery.isPlaceholderData.value)
  const runsSyncedAt = computed(() => runsQuery.data.value?.fetchedAt ?? null)
  const syncing = computed(() => dashboardQuery.isFetching.value || runsQuery.isFetching.value)
  const lastSyncedAt = computed(() => snapshot.value?.fetchedAt ?? (dashboardQuery.dataUpdatedAt.value ? new Date(dashboardQuery.dataUpdatedAt.value).toISOString() : null))

  const describe = (cause: Error | null) => (cause ? describeSyncError(toSyncError(cause)) : null)
  const error = computed<SyncError | null>(() => describe(dashboardQuery.error.value ?? runsQuery.error.value ?? secondaryIssuesQuery.error.value))
  const snapshotError = computed<SyncError | null>(() => describe(dashboardQuery.error.value))
  const secondaryIssuesError = computed<SyncError | null>(() => describe(secondaryIssuesQuery.error.value))
  const insightsError = computed<SyncError | null>(() => describe(insightsQuery.error.value))
  const runsError = computed<SyncError | null>(() => describe(runsQuery.error.value) ?? (!loaded.value ? snapshotError.value : null))

  const visibleReviewRequested = computed(() => filterBotPrs(reviewRequested.value, settings.showBotPrs))
  const reviewRequestedRepos = computed(() => new Set(visibleReviewRequested.value.map((p) => p.repo)))

  const visibleRepos = computed(() => filterVisible(repos.value, settings))

  const healthById = computed(() => {
    const map = new Map<string, ReturnType<typeof repoHealth>>()

    for (const r of repos.value) map.set(r.id, repoHealth(r, reviewRequestedRepos.value))

    return map
  })

  const failingRepos = computed(() => visibleRepos.value.filter((r) => isFailing(r.ci)))

  const failingRuns = computed(() => selectFailingRuns(runs.value))
  const activeRuns = computed(() => selectActiveRuns(runs.value))
  const recentRuns = computed(() => selectRecentRuns(runs.value))
  const workflowInsights = computed(() => buildWorkflowInsights(runs.value))
  const securityFindings = computed(() => buildSecurityFindings(repoInsights.value))

  const personalPrs = computed(() => [...new Map([...assignedPrs.value, ...myPrs.value].map((pr) => [pr.id, pr])).values()])
  const personalPrCount = computed(() => filterBotPrs(personalPrs.value, settings.showBotPrs).length)

  const visibleSecurityFindings = computed(() => {
    const names = new Set(visibleRepos.value.map((r) => r.nameWithOwner))

    return securityFindings.value.filter((f) => names.has(f.nameWithOwner))
  })

  const allAttention = computed(() =>
    buildAttention(
      { failingRepos: failingRepos.value, reviewRequested: visibleReviewRequested.value, myPrs: myPrs.value, securityFindings: visibleSecurityFindings.value, failingRuns: failingRuns.value },
      now.value,
    ),
  )

  const snoozedAttention = computed(() => applySnoozes(allAttention.value, snoozes.keys))
  const attention = computed(() => snoozedAttention.value.active)
  const snoozedCount = computed(() => snoozedAttention.value.snoozed)

  const unreadableSecurityCount = computed(() => unreadableSecurityRepos(visibleRepos.value, repoInsights.value).length)

  const clearAttention = computed(() =>
    resolveClearAttention({
      syncFailed: !!snapshotError.value,
      incomplete: overviewIncomplete.value,
      securityFailed: !!insightsError.value,
      securityLoaded: securityChecked.value,
      snoozed: snoozedCount.value,
    }),
  )

  const changed = computed(() => changes.changed)

  // Prune against unfiltered data so hiding bots, forks or archived repos in settings doesn't drop their snoozes.
  // Waiting for insights keeps security snoozes alive while that slower query is still loading.
  watch([snapshot, insightsQuery.data], ([snap, insights]) => {
    if (!insights || !snap?.reviewRequested || snap.coverage?.reviewRequested || snap.coverage?.repos || snap.coverage?.myPrs) return

    const items = buildAttention({
      failingRepos: snap.repos.filter((r) => isFailing(r.ci)),
      reviewRequested: snap.reviewRequested,
      myPrs: snap.myPrs,
      securityFindings: buildSecurityFindings(insights),
    })

    snoozes.prune(items, unreadableSecurityRepos(snap.repos, insights).map((r) => r.nameWithOwner))
  })

  function sortRepos(list: Repo[], by: RepoSort): Repo[] {
    return sortRepoList(list, by, healthById.value)
  }

  function sync(): Promise<void> {
    // Insights run one REST call per administered public repo, so a manual sync only refreshes them once stale.
    return queryClient.refetchQueries(
      { queryKey: githubKeys.all, type: 'active', predicate: (query) => query.isStale() || !isRepoInsightsKey(query.queryKey) },
      { cancelRefetch: false },
    )
  }

  return reactive({
    viewer,
    repos,
    reviewRequested,
    visibleReviewRequested,
    myPrs,
    assignedPrs,
    assignedIssues,
    myIssues,
    repoIssues,
    runs,
    rateLimit,
    syncing,
    lastSyncedAt,
    error,
    snapshotError,
    secondaryIssuesError,
    runsError,
    runsCoverage,
    coverage,
    overviewIncomplete,
    personalPrsIncomplete,
    runsUpdating,
    runsPrevious,
    runsSyncedAt,
    changed,
    loaded,
    secondaryIssuesLoaded,
    runsLoaded,
    visibleRepos,
    healthById,
    failingRepos,
    failingRuns,
    activeRuns,
    recentRuns,
    workflowInsights,
    repoInsights,
    insightsLoaded,
    insightsError,
    securityChecked,
    securityFindings,
    visibleSecurityFindings,
    personalPrs,
    personalPrCount,
    attention,
    snoozedCount,
    clearAttention,
    unreadableSecurityCount,
    sortRepos,
    sync,
  })
}

export type Dashboard = ReturnType<typeof createDashboard>

const DASHBOARD: InjectionKey<Dashboard> = Symbol('dashboard')

/** Call once in the root component so every consumer shares one set of query observers. */
export function provideDashboard(): Dashboard {
  const dashboard = createDashboard()

  provide(DASHBOARD, dashboard)

  return dashboard
}

export function useDashboard(): Dashboard {
  const dashboard = inject(DASHBOARD)

  if (!dashboard) throw new Error('useDashboard() needs provideDashboard() in an ancestor component')

  return dashboard
}

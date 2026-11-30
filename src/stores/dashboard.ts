import { defineStore } from 'pinia'
import { computed, ref, shallowRef } from 'vue'
import { fetchDashboard, fetchWorkflowRuns } from '@/services/github/api'
import { GitHubError } from '@/services/github/client'
import type { Issue, PullRequest, RateLimit, Repo, SyncError, Viewer, WorkflowRun } from '@/domain/types'
import { isFailing, repoHealth } from '@/domain/state'
import { describeFailure } from '@/domain/errors'
import { buildAttention } from '@/domain/attention'
import { activeRuns as selectActiveRuns, failingRuns as selectFailingRuns, recentRuns as selectRecentRuns } from '@/domain/runs'
import { actionsCandidates, sortRepos as sortRepoList, visibleRepos as filterVisible, type RepoSort } from '@/domain/repos'
import { diffSync } from '@/domain/changes'
import { useNow } from '@/composables/useNow'
import { notify } from '@/platform/tauri'
import { useAuthStore } from './auth'
import { useSettingsStore } from './settings'

const FLASH_CLEAR_MS = 1200

export const useDashboardStore = defineStore('dashboard', () => {
  const auth = useAuthStore()
  const settings = useSettingsStore()
  const now = useNow()

  const viewer = ref<Viewer | null>(null)
  const repos = shallowRef<Repo[]>([])
  const reviewRequested = shallowRef<PullRequest[]>([])
  const myPrs = shallowRef<PullRequest[]>([])
  const assignedPrs = shallowRef<PullRequest[]>([])
  const assignedIssues = shallowRef<Issue[]>([])
  const myIssues = shallowRef<Issue[]>([])
  const repoIssues = shallowRef<Issue[]>([])
  const runs = shallowRef<WorkflowRun[]>([])
  const rateLimit = ref<RateLimit | null>(null)

  const syncing = ref(false)
  const lastSyncedAt = ref<string | null>(null)
  const error = ref<SyncError | null>(null)
  /** Ids of rows whose data changed in the last sync (for the flash animation). */
  const changed = ref<Set<string>>(new Set())

  const loaded = computed(() => lastSyncedAt.value !== null)

  /* ---------- Derived ---------- */

  const reviewRequestedRepos = computed(() => new Set(reviewRequested.value.map((p) => p.repo)))

  const visibleRepos = computed(() => filterVisible(repos.value, settings))

  const healthById = computed(() => {
    const map = new Map<string, ReturnType<typeof repoHealth>>()

    for (const r of repos.value) map.set(r.id, repoHealth(r, reviewRequestedRepos.value))

    return map
  })

  const failingRepos = computed(() => visibleRepos.value.filter((r) => isFailing(r.ci)))

  const pinnedRepos = computed(() =>
    settings.pinned
      .map((name) => repos.value.find((r) => r.nameWithOwner === name))
      .filter((r): r is Repo => !!r),
  )

  const failingRuns = computed(() => selectFailingRuns(runs.value))
  const activeRuns = computed(() => selectActiveRuns(runs.value))
  const recentRuns = computed(() => selectRecentRuns(runs.value))

  const openPrCount = computed(() => new Set([...myPrs.value, ...reviewRequested.value, ...assignedPrs.value].map((p) => p.id)).size)

  const attention = computed(() =>
    buildAttention(
      { failingRepos: failingRepos.value, reviewRequested: reviewRequested.value, myPrs: myPrs.value },
      now.value,
    ),
  )

  function sortRepos(list: Repo[], by: RepoSort): Repo[] {
    return sortRepoList(list, by, healthById.value)
  }

  /* ---------- Sync ---------- */

  function notifyChanges(newlyFailing: Repo[], newReviews: PullRequest[]): void {
    if (!settings.notifications) return

    for (const r of newlyFailing.slice(0, 3)) {
      notify('CI failing', `${r.nameWithOwner} · ${r.defaultBranch ?? 'default branch'}`)
    }

    if (newReviews.length === 1) {
      const [pr] = newReviews
      notify('Review requested', `${pr.repo} #${pr.number} · ${pr.title}`)
    } else if (newReviews.length > 1) {
      notify('Review requested', `${newReviews.length} new pull requests are waiting for your review`)
    }
  }

  function applyChanges(next: { repos: Repo[]; reviewRequested: PullRequest[] }): void {
    const { changedIds, newlyFailing, newReviews } = diffSync(
      { repos: repos.value, reviewRequested: reviewRequested.value },
      next,
    )

    changed.value = changedIds

    if (changedIds.size) setTimeout(() => (changed.value = new Set()), FLASH_CLEAR_MS)
    notifyChanges(newlyFailing, newReviews)
  }

  async function sync(): Promise<void> {
    const token = auth.token

    if (!token || syncing.value) return
    syncing.value = true

    try {
      const snap = await fetchDashboard(token)
      const candidates = actionsCandidates(snap.repos, settings.pinned, settings.actionsRepoLimit)
      const { runs: nextRuns, rateLimit: restLimit } = await fetchWorkflowRuns(token, candidates)

      if (loaded.value) applyChanges(snap)

      viewer.value = snap.viewer
      repos.value = snap.repos
      reviewRequested.value = snap.reviewRequested
      myPrs.value = snap.myPrs
      assignedPrs.value = snap.assignedPrs
      assignedIssues.value = snap.assignedIssues
      myIssues.value = snap.myIssues
      repoIssues.value = snap.repoIssues
      runs.value = nextRuns
      rateLimit.value = snap.rateLimit ?? restLimit
      lastSyncedAt.value = new Date().toISOString()
      error.value = null
    } catch (err) {
      if (err instanceof GitHubError && err.kind !== 'other') {
        error.value = { kind: err.kind, message: err.message, resetAt: err.resetAt }

        if (err.kind === 'auth') auth.markExpired()
      } else {
        error.value = { kind: 'other', message: describeFailure("Couldn't sync with GitHub", err instanceof Error ? err.message : String(err), 'Retry now or wait for the next sync.') }
      }
    } finally {
      syncing.value = false
    }
  }

  function reset(): void {
    viewer.value = null
    repos.value = []
    reviewRequested.value = []
    myPrs.value = []
    assignedPrs.value = []
    assignedIssues.value = []
    myIssues.value = []
    repoIssues.value = []
    runs.value = []
    lastSyncedAt.value = null
    error.value = null
  }

  return {
    viewer,
    repos,
    reviewRequested,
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
    changed,
    loaded,
    visibleRepos,
    healthById,
    failingRepos,
    pinnedRepos,
    failingRuns,
    activeRuns,
    recentRuns,
    openPrCount,
    attention,
    sortRepos,
    sync,
    reset,
  }
})

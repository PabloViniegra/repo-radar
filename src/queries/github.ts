import { computed, type Ref } from 'vue'
import { useMutation, useMutationState, useQuery, useQueryClient } from '@tanstack/vue-query'
import {
  enableAutoMerge,
  fetchActivity,
  fetchRepoInsights,
  fetchDashboard,
  fetchPullRequestDetail,
  fetchSecondaryIssues,
  fetchWorkflowRunAttempt,
  fetchWorkflowRunDetail,
  fetchWorkflowRuns,
  rerunWorkflowRun,
  type SecondaryIssuesResult,
} from '@/services/github/api'
import { actionsCandidates } from '@/domain/repos'
import { passedOnRetry, previousAttempt, type RerunMode } from '@/domain/runs'
import { withAutoMerge } from '@/domain/prs'
import type { DashboardSnapshot, PullRequest, Repo, RepoInsight, WorkflowRun } from '@/domain/types'
import { useAuthStore } from '@/stores/auth'
import { useSettingsStore } from '@/stores/settings'
import { readCache, writeCache } from './cache'
import { githubKeys } from './keys'

const MINUTE_MS = 60_000
const INSIGHTS_INTERVAL_MS = 30 * MINUTE_MS

function requireToken(token: string | null): string {
  if (!token) throw new Error('Not signed in to GitHub')

  return token
}

// Signing out empties the query cache, but a mounted observer still remembers the previous account's query.
function useKeepSessionData() {
  const cache = useQueryClient().getQueryCache()

  return <T>(previous: T | undefined, query: { queryHash: string } | undefined): T | undefined =>
    query && cache.get(query.queryHash) === query ? previous : undefined
}

function usePollInterval(): Readonly<Ref<number>> {
  const settings = useSettingsStore()

  return computed(() => Math.max(1, settings.pollMinutes) * MINUTE_MS)
}

type WorkflowRunsResult = Awaited<ReturnType<typeof fetchWorkflowRuns>>

interface CachedWorkflowRuns {
  reposKey: string
  result: WorkflowRunsResult
}

export function useDashboardQuery() {
  const auth = useAuthStore()
  const settings = useSettingsStore()
  const client = useQueryClient()

  return useQuery({
    queryKey: githubKeys.dashboard(),
    queryFn: async () => {
      const token = requireToken(auth.token)

      const snapshot = await fetchDashboard(token, {
        onRepoCandidates: (candidates) => {
          if (auth.token !== token) return

          const selected = actionsCandidates(candidates, settings.pinned, settings.actionsRepoLimit)
          const names = selected.map((r) => r.nameWithOwner)
          const key = names.join('\n')

          void client.prefetchQuery({
            queryKey: githubKeys.workflowRuns(names),
            queryFn: async () => {
              const result = await fetchWorkflowRuns(token, selected)

              if (auth.token === token) writeCache<CachedWorkflowRuns>('workflow-runs', { reposKey: key, result })

              return result
            },
          })
        },
      })

      if (auth.token === token) writeCache('dashboard', snapshot)

      return snapshot
    },
    enabled: () => !!auth.token,
    initialData: () => readCache<DashboardSnapshot>('dashboard')?.data,
    initialDataUpdatedAt: () => readCache<DashboardSnapshot>('dashboard')?.updatedAt,
    refetchInterval: usePollInterval(),
    refetchIntervalInBackground: true,
  })
}

export function useSecondaryIssuesQuery() {
  const auth = useAuthStore()

  return useQuery({
    queryKey: githubKeys.secondaryIssues(),
    queryFn: async () => {
      const token = requireToken(auth.token)
      const result = await fetchSecondaryIssues(token)

      if (auth.token === token) writeCache('secondary-issues', result)

      return result
    },
    enabled: () => !!auth.token,
    initialData: () => readCache<SecondaryIssuesResult>('secondary-issues')?.data,
    initialDataUpdatedAt: () => readCache<SecondaryIssuesResult>('secondary-issues')?.updatedAt,
    refetchInterval: usePollInterval(),
    refetchIntervalInBackground: true,
  })
}

export function useWorkflowRunsQuery(repos: Readonly<Ref<Repo[] | undefined>>) {
  const auth = useAuthStore()
  const keepSessionData = useKeepSessionData()
  const settings = useSettingsStore()

  const candidates = computed(() => actionsCandidates(repos.value ?? [], settings.pinned, settings.actionsRepoLimit))
  const names = computed(() => candidates.value.map((r) => r.nameWithOwner))
  const reposKey = computed(() => names.value.join('\n'))

  const cached = () => {
    const entry = readCache<CachedWorkflowRuns>('workflow-runs')

    return entry?.data.reposKey === reposKey.value ? entry : undefined
  }

  return useQuery({
    queryKey: () => githubKeys.workflowRuns(names.value),
    queryFn: async () => {
      const token = requireToken(auth.token)
      const selected = candidates.value
      const key = reposKey.value
      const result = await fetchWorkflowRuns(token, selected)

      if (auth.token === token) writeCache<CachedWorkflowRuns>('workflow-runs', { reposKey: key, result })

      return result
    },
    enabled: () => !!auth.token && repos.value !== undefined,
    initialData: () => cached()?.data.result,
    initialDataUpdatedAt: () => cached()?.updatedAt,
    placeholderData: keepSessionData,
    refetchInterval: usePollInterval(),
    refetchIntervalInBackground: true,
  })
}

export function useWorkflowRerunStatus(run: () => WorkflowRun) {
  const states = useMutationState(() => ({
    filters: { mutationKey: githubKeys.rerun(run()), exact: true },
    select: (mutation) => mutation.state.status,
  }))

  return computed(() => states.value[states.value.length - 1])
}

export function useRerunWorkflowRun(run: () => WorkflowRun) {
  const auth = useAuthStore()
  const client = useQueryClient()

  return useMutation(() => ({
    mutationKey: githubKeys.rerun(run()),
    mutationFn: ({ run, mode }: { run: WorkflowRun; mode: RerunMode }) => rerunWorkflowRun(requireToken(auth.token), run, mode),
    onSuccess: (_data, { run }) => {
      void client.invalidateQueries({ queryKey: githubKeys.workflowRunsAll() })
      void client.invalidateQueries({ queryKey: githubKeys.runDetailAll(run.repo, run.id) })
    },
  }))
}

export function useEnableAutoMerge() {
  const auth = useAuthStore()
  const client = useQueryClient()

  return useMutation({
    mutationFn: (pr: PullRequest) => enableAutoMerge(requireToken(auth.token), pr),
    onSuccess: (_data, pr) => {
      client.setQueryData<DashboardSnapshot>(githubKeys.dashboard(), (snapshot) => snapshot && withAutoMerge(snapshot, pr.id))
      void client.invalidateQueries({ queryKey: githubKeys.dashboard() })
    },
  })
}

export function usePullRequestDetailQuery(pr: Readonly<Ref<PullRequest | null>>) {
  const auth = useAuthStore()

  return useQuery({
    queryKey: () => githubKeys.prDetail(pr.value?.repo ?? '', pr.value?.number ?? 0),
    queryFn: () => {
      if (!pr.value) throw new Error('No pull request selected')

      return fetchPullRequestDetail(requireToken(auth.token), pr.value)
    },
    enabled: () => !!auth.token && !!pr.value,
    staleTime: MINUTE_MS,
  })
}

export function useWorkflowRunDetailQuery(run: Readonly<Ref<WorkflowRun>>) {
  const auth = useAuthStore()

  return useQuery({
    queryKey: () => githubKeys.runDetail(run.value),
    queryFn: () => fetchWorkflowRunDetail(requireToken(auth.token), run.value),
    enabled: () => !!auth.token,
    placeholderData: (previous, query) => (query?.queryKey[3] === run.value.id && query.queryKey[4] === run.value.attempt ? previous : undefined),
    staleTime: MINUTE_MS,
  })
}

export function useRetryRecovery(run: Readonly<Ref<WorkflowRun>>): Readonly<Ref<boolean>> {
  const auth = useAuthStore()
  const attempt = computed(() => previousAttempt(run.value))

  const query = useQuery({
    queryKey: () => githubKeys.runAttempt(run.value.repo, run.value.id, attempt.value ?? 0),
    queryFn: () => {
      if (attempt.value === null) throw new Error('No previous workflow attempt')

      return fetchWorkflowRunAttempt(requireToken(auth.token), run.value, attempt.value)
    },
    enabled: () => !!auth.token && attempt.value !== null,
    staleTime: 'static',
  })

  return computed(() => !!query.data.value && passedOnRetry(run.value, query.data.value))
}

interface CachedRepoInsights {
  idsKey: string
  insights: RepoInsight[]
}

// Repo hygiene and security alerts change slowly; a 30-minute cadence keeps secret-scanning REST calls rare.
export function useRepoInsightsQuery(repos: Readonly<Ref<Repo[] | undefined>>) {
  const auth = useAuthStore()
  const keepSessionData = useKeepSessionData()
  // Sorted because the repo list is ordered by last push, which would otherwise change the key on every push.
  const ids = computed(() => (repos.value ?? []).filter((r) => !r.isArchived).map((r) => r.id).sort())
  const idsKey = computed(() => ids.value.join('\n'))

  const cached = () => {
    const entry = readCache<CachedRepoInsights>('repo-insights')

    return entry?.data.idsKey === idsKey.value ? entry : undefined
  }

  return useQuery({
    queryKey: () => githubKeys.repoInsights(ids.value),
    queryFn: async () => {
      const token = requireToken(auth.token)
      const key = idsKey.value
      const insights = await fetchRepoInsights(token, ids.value)

      if (auth.token === token) writeCache<CachedRepoInsights>('repo-insights', { idsKey: key, insights })

      return insights
    },
    enabled: () => !!auth.token && repos.value !== undefined,
    initialData: () => cached()?.data.insights,
    initialDataUpdatedAt: () => cached()?.updatedAt,
    placeholderData: keepSessionData,
    staleTime: INSIGHTS_INTERVAL_MS,
    refetchInterval: INSIGHTS_INTERVAL_MS,
  })
}

export function useActivityQuery(since: Readonly<Ref<string>>) {
  const auth = useAuthStore()
  const keepSessionData = useKeepSessionData()

  return useQuery({
    queryKey: () => githubKeys.activity(since.value),
    queryFn: () => fetchActivity(requireToken(auth.token), since.value),
    enabled: () => !!auth.token,
    placeholderData: keepSessionData,
    refetchInterval: usePollInterval(),
  })
}

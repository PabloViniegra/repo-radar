import { computed, type Ref } from 'vue'
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/vue-query'
import { fetchDashboard, fetchWorkflowRuns, rerunWorkflowRun } from '@/services/github/api'
import { actionsCandidates } from '@/domain/repos'
import type { RerunMode } from '@/domain/runs'
import type { Repo, WorkflowRun } from '@/domain/types'
import { useAuthStore } from '@/stores/auth'
import { useSettingsStore } from '@/stores/settings'
import { githubKeys } from './keys'

const MINUTE_MS = 60_000

function requireToken(token: string | null): string {
  if (!token) throw new Error('Not signed in to GitHub')

  return token
}

function usePollInterval(): Readonly<Ref<number>> {
  const settings = useSettingsStore()

  return computed(() => Math.max(1, settings.pollMinutes) * MINUTE_MS)
}

export function useDashboardQuery() {
  const auth = useAuthStore()

  return useQuery({
    queryKey: githubKeys.dashboard(),
    queryFn: () => fetchDashboard(requireToken(auth.token)),
    enabled: () => !!auth.token,
    refetchInterval: usePollInterval(),
    refetchIntervalInBackground: true,
  })
}

export function useWorkflowRunsQuery(repos: Readonly<Ref<Repo[] | undefined>>) {
  const auth = useAuthStore()
  const settings = useSettingsStore()

  const candidates = computed(() => actionsCandidates(repos.value ?? [], settings.pinned, settings.actionsRepoLimit))

  return useQuery({
    queryKey: () => githubKeys.workflowRuns(candidates.value.map((r) => r.nameWithOwner)),
    queryFn: () => fetchWorkflowRuns(requireToken(auth.token), candidates.value),
    enabled: () => !!auth.token && repos.value !== undefined,
    placeholderData: keepPreviousData,
    refetchInterval: usePollInterval(),
    refetchIntervalInBackground: true,
  })
}

export function useRerunWorkflowRun() {
  const auth = useAuthStore()
  const client = useQueryClient()

  return useMutation({
    mutationFn: ({ run, mode }: { run: WorkflowRun; mode: RerunMode }) => rerunWorkflowRun(requireToken(auth.token), run, mode),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: githubKeys.workflowRunsAll() })
    },
  })
}

import { computed } from 'vue'
import type { WorkflowRun } from '@/domain/types'
import { useDashboard } from '@/queries/useDashboard'

export function useInspectedRun(opened: () => WorkflowRun) {
  const dashboard = useDashboard()

  const listed = computed(() => {
    if (dashboard.runsPrevious || dashboard.runsError) return

    const run = opened()

    return dashboard.runs.find((candidate) => candidate.id === run.id && candidate.repo === run.repo)
  })

  const current = computed<WorkflowRun>((previous) => {
    const run = listed.value
    const known = previous ?? opened()

    return run && run.attempt >= known.attempt ? run : known
  })

  const confirmed = computed(() => listed.value === current.value)

  return { current, confirmed }
}

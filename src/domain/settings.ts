export const POLL_MINUTE_PRESETS = [1, 5, 10, 30] as const
export const ACTIONS_LIMIT_PRESETS = [5, 15, 25, 40] as const

export interface SelectOption<T> {
  value: T
  label: string
}

export function pollMinuteOptions(current: number): SelectOption<number>[] {
  const values: number[] = [...POLL_MINUTE_PRESETS]

  if (current > 0 && !values.includes(current)) {
    values.push(current)
    values.sort((a, b) => a - b)
  }

  return values.map((m) => ({ value: m, label: m === 1 ? '1 minuto' : `${m} minutos` }))
}

export function actionsLimitOptions(current: number): SelectOption<number>[] {
  const values: number[] = [...ACTIONS_LIMIT_PRESETS]

  if (current > 0 && !values.includes(current)) {
    values.push(current)
    values.sort((a, b) => a - b)
  }

  return values.map((n) => ({ value: n, label: String(n) }))
}

export interface ActionsQuotaEstimate {
  perHour: number
  high: boolean
}

export function estimateActionsRequestsPerHour(
  pollMinutes: number,
  actionsRepoLimit: number,
  hourlyQuota = 5000,
): ActionsQuotaEstimate {
  const safeMinutes = Math.max(1, pollMinutes)
  const safeRepos = Math.max(0, actionsRepoLimit)
  const perHour = Math.round((60 / safeMinutes) * safeRepos)

  return {
    perHour,
    high: hourlyQuota > 0 && perHour >= hourlyQuota * 0.4,
  }
}

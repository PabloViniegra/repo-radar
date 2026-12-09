import { isRunFailed, type StateMeta } from './state'
import { relativeTime } from './time'
import type { WorkflowRun } from './types'

export interface RedStreak {
  runs: number
  since: string
  atLeast: boolean
}

export interface DurationTrend {
  medianSeconds: number
  changePct: number | null
}

export interface WorkflowInsight {
  key: string
  repo: string
  name: string
  url: string
  streak: RedStreak | null
  flaky: boolean
  duration: DurationTrend | null
}

const NEUTRAL = new Set(['cancelled', 'skipped', 'neutral', 'stale'])
const MIN_TREND_SAMPLES = 6
const FLAKY_THRESHOLD = 2
const TREND_THRESHOLD_PCT = 20

function isSuccess(run: WorkflowRun): boolean {
  return run.status === 'completed' && run.conclusion === 'success'
}

function byCreated(runs: WorkflowRun[]): WorkflowRun[] {
  return [...runs].sort((a, b) => a.createdAt.localeCompare(b.createdAt))
}

/** `history` is one workflow on one branch; neutral and unfinished runs neither extend nor break a streak. */
export function redStreak(history: WorkflowRun[]): RedStreak | null {
  const decided = byCreated(history).filter((run) => run.status === 'completed' && !NEUTRAL.has(run.conclusion ?? ''))
  let count = 0

  while (count < decided.length && isRunFailed(decided[decided.length - 1 - count])) count++

  if (!count) return null

  const first = decided[decided.length - count]

  return { runs: count, since: first.createdAt, atLeast: count === decided.length }
}

export function flakyEvidence(history: WorkflowRun[]): number {
  const retried = history.filter((run) => isSuccess(run) && run.attempt > 1).length
  const outcomes = new Map<string, { failed: boolean; passed: boolean }>()

  for (const run of history) {
    const entry = outcomes.get(run.sha) ?? { failed: false, passed: false }

    if (isRunFailed(run)) entry.failed = true

    if (isSuccess(run)) entry.passed = true
    outcomes.set(run.sha, entry)
  }

  const mixed = [...outcomes.values()].filter((o) => o.failed && o.passed).length

  return retried + mixed
}

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)

  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2
}

// Only successful runs: a failure that aborts early would read as a speed-up.
export function durationTrend(history: WorkflowRun[]): DurationTrend | null {
  const seconds = byCreated(history)
    .filter((run) => isSuccess(run) && run.startedAt)
    .map((run) => (new Date(run.updatedAt).getTime() - new Date(run.startedAt ?? run.createdAt).getTime()) / 1000)

  if (!seconds.length) return null

  if (seconds.length < MIN_TREND_SAMPLES) return { medianSeconds: median(seconds), changePct: null }

  const half = Math.floor(seconds.length / 2)
  const older = median(seconds.slice(0, half))
  const newer = median(seconds.slice(seconds.length - half))

  return { medianSeconds: median(seconds), changePct: older ? Math.round(((newer - older) / older) * 100) : null }
}

function rank(insight: WorkflowInsight): number {
  if (insight.streak) return 0

  return insight.flaky ? 1 : 2
}

export function workflowInsights(runs: WorkflowRun[]): WorkflowInsight[] {
  const groups = new Map<string, WorkflowRun[]>()

  for (const run of runs) {
    if (!run.isDefaultBranch) continue
    const key = `${run.repo}|${run.name}`

    groups.set(key, [...(groups.get(key) ?? []), run])
  }

  const insights = [...groups].map(([key, group]): WorkflowInsight => {
    const sorted = byCreated(group)
    const latest = sorted[sorted.length - 1]

    return {
      key,
      repo: latest.repo,
      name: latest.name,
      url: latest.url,
      streak: redStreak(sorted),
      flaky: flakyEvidence(sorted) >= FLAKY_THRESHOLD,
      duration: durationTrend(sorted),
    }
  })

  return insights.sort(
    (a, b) =>
      rank(a) - rank(b) ||
      (b.streak?.runs ?? 0) - (a.streak?.runs ?? 0) ||
      Math.abs(b.duration?.changePct ?? 0) - Math.abs(a.duration?.changePct ?? 0) ||
      a.key.localeCompare(b.key),
  )
}

export function isNotableInsight(insight: WorkflowInsight): boolean {
  return !!insight.streak || insight.flaky || trendText(insight.duration?.changePct ?? null) !== null
}

// Only a red streak or a flaky workflow lights a lamp; a duration change or a stable workflow asks nothing of the user.
export function insightMeta(insight: WorkflowInsight): StateMeta {
  if (insight.streak) return { state: 'alert', icon: 'x-circle-fill', label: 'En rojo' }

  if (insight.flaky) return { state: 'caution', icon: 'alert', label: 'Inestable' }

  if (isNotableInsight(insight)) return { state: 'idle', icon: 'clock', label: 'Duración cambiada' }

  return { state: 'idle', icon: 'check-circle', label: 'Estable' }
}

export function streakText(streak: RedStreak, now = Date.now()): string {
  const runs = `${streak.runs} ${streak.runs === 1 ? 'ejecución' : 'ejecuciones'}`

  return streak.atLeast
    ? `En rojo ${relativeTime(streak.since, now)} o más · al menos ${runs}`
    : `En rojo ${relativeTime(streak.since, now)} · ${runs}`
}

export function trendText(changePct: number | null): string | null {
  if (changePct === null || Math.abs(changePct) < TREND_THRESHOLD_PCT) return null

  return changePct > 0 ? `+${changePct}% más lento` : `−${Math.abs(changePct)}% más rápido`
}

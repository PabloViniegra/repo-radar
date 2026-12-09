import { describe, expect, it } from 'vitest'
import { durationTrend, flakyEvidence, insightMeta, isNotableInsight, redStreak, streakText, trendText, workflowInsights, type WorkflowInsight } from './ciInsights'
import type { WorkflowRun } from './types'

let nextId = 1

const run = (conclusion: string | null, overrides: Partial<WorkflowRun> = {}): WorkflowRun => {
  const id = nextId++
  const createdAt = new Date(Date.UTC(2026, 0, 1, 0, id)).toISOString()

  return {
    id, name: 'CI', title: '', runNumber: id, repo: 'o/r', url: `u${id}`, status: conclusion ? 'completed' : 'in_progress', conclusion,
    branch: 'main', sha: `sha${id}`, attempt: 1, event: 'push', createdAt, updatedAt: createdAt, startedAt: createdAt,
    isDefaultBranch: true, hasOpenPr: false, ...overrides,
  }
}

const timed = (seconds: number): WorkflowRun => {
  const base = run('success')
  const updatedAt = new Date(new Date(base.createdAt).getTime() + seconds * 1000).toISOString()

  return { ...base, updatedAt }
}

describe('redStreak', () => {
  it('counts consecutive failures from the newest run and dates the first one', () => {
    const passed = run('success')
    const first = run('failure')
    const history = [passed, first, run('failure'), run('failure')]

    expect(redStreak(history)).toEqual({ runs: 3, since: first.createdAt, atLeast: false })
  })

  it('ignores runs still in progress and cancelled runs inside the streak', () => {
    const passed = run('success')
    const first = run('failure')
    const history = [passed, first, run('cancelled'), run('timed_out'), run(null)]

    expect(redStreak(history)).toEqual({ runs: 2, since: first.createdAt, atLeast: false })
  })

  it('marks the streak as a lower bound when no success was loaded before it', () => {
    const first = run('failure')

    expect(redStreak([first, run('failure')])).toEqual({ runs: 2, since: first.createdAt, atLeast: true })
  })

  it('has no streak when the newest finished run passed', () => {
    expect(redStreak([run('failure'), run('success'), run(null)])).toBeNull()
    expect(redStreak([])).toBeNull()
  })
})

describe('flakyEvidence', () => {
  it('counts runs that passed on a retry and commits with both outcomes', () => {
    const history = [
      run('failure', { sha: 'a' }),
      run('success', { sha: 'a' }),
      run('success', { attempt: 2 }),
      run('success'),
      run('failure'),
    ]

    expect(flakyEvidence(history)).toBe(2)
  })

  it('finds nothing in a history that fails and passes on different commits', () => {
    expect(flakyEvidence([run('failure'), run('success'), run('failure')])).toBe(0)
  })
})

describe('durationTrend', () => {
  it('compares the median of the newer half of successful runs with the older half', () => {
    const history = [timed(100), timed(100), timed(100), timed(150), timed(150), timed(150)]

    expect(durationTrend(history)).toEqual({ medianSeconds: 125, changePct: 50 })
  })

  it('reports the median without a trend when there are too few successful runs', () => {
    expect(durationTrend([timed(60), timed(120), run('failure')])).toEqual({ medianSeconds: 90, changePct: null })
  })

  it('has no duration without finished successful runs', () => {
    expect(durationTrend([run('failure'), run(null)])).toBeNull()
  })
})

describe('workflowInsights', () => {
  it('groups default-branch runs per workflow and ranks red streaks first', () => {
    const green = [run('success', { name: 'Lint' })]
    const red = [run('success', { name: 'Test' }), run('failure', { name: 'Test' })]
    const branch = [run('failure', { name: 'Lint', isDefaultBranch: false, branch: 'feat' })]

    const insights = workflowInsights([...green, ...branch, ...red].reverse())

    expect(insights.map((i) => i.name)).toEqual(['Test', 'Lint'])
    expect(insights[0]).toMatchObject({ repo: 'o/r', url: red[1].url, streak: { runs: 1 } })
    expect(insights[1].streak).toBeNull()
  })

  it('flags a workflow as flaky from two pieces of evidence', () => {
    const insights = workflowInsights([run('success', { attempt: 2 }), run('success'), run('success', { attempt: 3 })])

    expect(insights[0].flaky).toBe(true)
  })
})

describe('insight labels', () => {
  const base: WorkflowInsight = { key: 'o/r|CI', repo: 'o/r', name: 'CI', url: '', streak: null, flaky: false, duration: null }

  it('prefers the red streak over flakiness for the row state', () => {
    expect(insightMeta({ ...base, flaky: true, streak: { runs: 2, since: '2026-01-01T00:00:00Z', atLeast: false } }).state).toBe('alert')
    expect(insightMeta({ ...base, flaky: true }).state).toBe('caution')
    expect(insightMeta(base)).toMatchObject({ state: 'idle', label: 'Estable' })
  })

  it('treats only red, flaky or clearly slower or faster workflows as notable', () => {
    const slower = { ...base, duration: { medianSeconds: 90, changePct: 35 } }

    expect(isNotableInsight(base)).toBe(false)
    expect(isNotableInsight({ ...base, duration: { medianSeconds: 90, changePct: 10 } })).toBe(false)
    expect(isNotableInsight(slower)).toBe(true)
    expect(insightMeta(slower)).toMatchObject({ state: 'idle', label: 'Duración cambiada' })
  })

  it('describes a streak, flagging lower bounds', () => {
    const now = Date.parse('2026-01-04T00:00:00Z')

    expect(streakText({ runs: 1, since: '2026-01-01T00:00:00Z', atLeast: false }, now)).toBe('En rojo hace 3d · 1 ejecución')
    expect(streakText({ runs: 4, since: '2026-01-01T00:00:00Z', atLeast: true }, now)).toBe('En rojo hace 3d o más · al menos 4 ejecuciones')
  })

  it('only reports a duration trend beyond the noise threshold', () => {
    expect(trendText(35)).toBe('+35% más lento')
    expect(trendText(-25)).toBe('−25% más rápido')
    expect(trendText(10)).toBeNull()
    expect(trendText(null)).toBeNull()
  })
})

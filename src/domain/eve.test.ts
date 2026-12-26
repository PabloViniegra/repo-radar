import { describe, expect, it } from 'vitest'
import {
  DEFAULT_EVE_URL,
  buildClientContext,
  defaultPromptForContext,
  describeActivity,
  describeInteraction,
  describeInteractionOutcome,
  interactionPhase,
  describeToolState,
  formatContextLabel,
  normalizeEveUrl,
} from './eve'
import type { PullRequest, Repo, WorkflowRun } from './types'
import type { AttentionItem } from './attention'

const sampleRepo: Repo = {
  id: 'repo-1',
  name: 'repo-radar',
  owner: 'pablo',
  nameWithOwner: 'pablo/repo-radar',
  url: 'https://github.com/pablo/repo-radar',
  description: null,
  isPrivate: false,
  isArchived: false,
  isFork: false,
  pushedAt: '2026-11-30T10:00:00Z',
  defaultBranch: 'main',
  defaultBranchSha: null,
  language: { name: 'TypeScript', color: '#3178c6' },
  openPrs: 2,
  openIssues: 5,
  stargazerCount: 10,
  ci: 'FAILURE',
}

const samplePr: PullRequest = {
  id: 'pr-1',
  number: 42,
  title: 'Integrate Eve agent drawer',
  url: 'https://github.com/pablo/repo-radar/pull/42',
  repo: 'pablo/repo-radar',
  author: { login: 'pablo', avatarUrl: 'https://avatars.githubusercontent.com/u/1' },
  state: 'OPEN',
  isDraft: false,
  createdAt: '2026-11-29T10:00:00Z',
  updatedAt: '2026-11-30T10:00:00Z',
  reviewDecision: 'REVIEW_REQUIRED',
  ci: 'SUCCESS',
  labels: [],
  comments: 3,
  autoMerge: false,
  mergeState: 'UNKNOWN',
}

const sampleRun: WorkflowRun = {
  id: 99,
  repo: 'pablo/repo-radar',
  name: 'CI',
  title: 'fix: build',
  branch: 'main',
  isDefaultBranch: true,
  hasOpenPr: false,
  sha: 'abcdef1234567',
  event: 'push',
  status: 'completed',
  conclusion: 'failure',
  url: 'https://github.com/pablo/repo-radar/actions/runs/99',
  createdAt: '2026-11-30T09:50:00Z',
  startedAt: '2026-11-30T09:51:00Z',
  updatedAt: '2026-11-30T09:55:00Z',
  runNumber: 12,
  attempt: 1,
}

const sampleAttention: AttentionItem = {
  id: 'att-1',
  severity: 1,
  repo: 'pablo/repo-radar',
  title: 'CI fallando en main',
  detail: 'CI #12',
  url: 'https://github.com/pablo/repo-radar/actions/runs/99',
  at: '2026-11-30T09:55:00Z',
  icon: 'x-circle',
  state: 'alert',
}

describe('normalizeEveUrl', () => {
  it('accepts https URLs and strips trailing slashes', () => {
    expect(normalizeEveUrl('  https://github-manager-eve.vercel.app///  ')).toBe(DEFAULT_EVE_URL)
    expect(normalizeEveUrl('https://example.com/custom/')).toBe('https://example.com/custom')
  })

  it('accepts localhost http URLs for local eve dev', () => {
    expect(normalizeEveUrl('http://localhost:2000/')).toBe('http://localhost:2000')
    expect(normalizeEveUrl('http://127.0.0.1:2000')).toBe('http://127.0.0.1:2000')
  })

  it('rejects insecure non-local URLs and malformed input', () => {
    expect(normalizeEveUrl('')).toBe('')
    expect(normalizeEveUrl('http://github-manager-eve.vercel.app')).toBe('')
    expect(normalizeEveUrl('javascript:alert(1)')).toBe('')
    expect(normalizeEveUrl('not a url')).toBe('')
  })
})

describe('context helpers', () => {
  it('formats compact labels for each context kind', () => {
    expect(formatContextLabel({ kind: 'repo', repo: sampleRepo })).toBe('pablo/repo-radar')
    expect(formatContextLabel({ kind: 'pr', pr: samplePr })).toBe('pablo/repo-radar#42')
    expect(formatContextLabel({ kind: 'run', run: sampleRun })).toBe('CI #12 · pablo/repo-radar')
    expect(formatContextLabel({ kind: 'attention', item: sampleAttention })).toBe('pablo/repo-radar · CI fallando en main')
  })

  it('generates contextual Spanish prompts', () => {
    expect(defaultPromptForContext({ kind: 'repo', repo: sampleRepo })).toContain('pablo/repo-radar')
    expect(defaultPromptForContext({ kind: 'pr', pr: samplePr })).toContain('#42')
    expect(defaultPromptForContext({ kind: 'run', run: sampleRun })).toContain('CI')
    expect(defaultPromptForContext({ kind: 'attention', item: sampleAttention })).toContain('CI fallando en main')
  })

  it('builds structured clientContext payloads', () => {
    expect(buildClientContext(null)).toBeUndefined()
    expect(buildClientContext(null, 'pablo')).toEqual({ source: 'repo-radar', viewer: 'pablo' })
    expect(buildClientContext({ kind: 'pr', pr: samplePr }, 'pablo')).toMatchObject({
      source: 'repo-radar',
      viewer: 'pablo',
      kind: 'pull_request',
      repo: 'pablo/repo-radar',
      number: 42,
      ci: 'SUCCESS',
    })
    expect(buildClientContext({ kind: 'run', run: sampleRun })).toMatchObject({
      kind: 'workflow_run',
      workflow: 'CI',
      runNumber: 12,
      conclusion: 'failure',
    })
  })
})

describe('describeToolState', () => {
  it('maps streaming, completed, and failed states to semantic tones and icons', () => {
    expect(describeToolState('streaming')).toEqual({ label: 'Preparando…', tone: 'caution', icon: 'sync', active: true })
    expect(describeToolState('running')).toEqual({ label: 'Ejecutando…', tone: 'caution', icon: 'sync', active: true })
    expect(describeToolState('completed')).toEqual({ label: 'Completado', tone: 'ok', icon: 'check-circle', active: false })
    expect(describeToolState('failed')).toEqual({ label: 'Error', tone: 'alert', icon: 'x-circle', active: false })
  })
})

describe('describeActivity', () => {
  it('reports resuming, thinking, reasoning, tool execution, waiting, writing, and idle', () => {
    expect(describeActivity('resuming', [])).toEqual({ label: 'Recuperando sesión…', phase: 'resuming', active: true })
    expect(describeActivity('busy', [])).toEqual({ label: 'Pensando…', phase: 'thinking', active: true })
    expect(describeActivity('busy', [{ type: 'reasoning', state: 'streaming' }])).toEqual({
      label: 'Razonando…',
      phase: 'reasoning',
      active: true,
    })
    expect(
      describeActivity('busy', [{ type: 'tool', name: 'list_prs', label: 'Listar PRs', state: 'running' }]),
    ).toEqual({ label: 'Ejecutando Listar PRs…', phase: 'tool', active: true })
    expect(describeActivity('busy', [{ type: 'text', state: 'streaming' }])).toEqual({
      label: 'Escribiendo respuesta…',
      phase: 'writing',
      active: true,
    })
    expect(describeActivity('idle', [{ type: 'interaction', status: 'open' }])).toEqual({
      label: 'Esperando tu confirmación…',
      phase: 'waiting',
      active: true,
    })
    expect(describeActivity('idle', [{ type: 'interaction', status: 'open', request: { kind: 'approval' } }]).label).toBe(
      'Esperando tu aprobación…',
    )
    expect(
      describeActivity('idle', [
        { type: 'tool', name: 'merge', label: 'Merge', state: 'waiting', interaction: { status: 'open', request: { kind: 'question' } } },
      ]).label,
    ).toBe('Esperando tu respuesta…')
    expect(
      describeActivity('idle', [
        { type: 'interaction', status: 'open', request: { kind: 'approval' } },
        { type: 'interaction', status: 'open', request: { kind: 'question' } },
      ]).label,
    ).toBe('Esperando tu aprobación…')
    expect(describeActivity('busy', [{ type: 'data' }])).toEqual({
      label: 'Pensando…',
      phase: 'thinking',
      active: true,
    })
    expect(describeActivity('idle', [])).toEqual({ label: 'Listo', phase: 'idle', active: false })
  })
})

describe('describeInteraction', () => {
  it('gives each request kind its own title and icon, with a fallback for unknown kinds', () => {
    expect(describeInteraction('approval')).toMatchObject({ title: 'Aprobación requerida', icon: 'shield' })
    expect(describeInteraction('sign-in')).toMatchObject({ icon: 'sign-in' })
    expect(describeInteraction('future-kind')).toMatchObject({ title: 'Confirmación requerida' })
  })
})

describe('describeInteractionOutcome', () => {
  it('words an accepted outcome by kind and maps negative and abandoned endings to their tones', () => {
    expect(describeInteractionOutcome('approval', 'accepted')).toEqual({ label: 'Aprobado', tone: 'ok', icon: 'check-circle' })
    expect(describeInteractionOutcome('sign-in', 'accepted').label).toBe('Conectado')
    expect(describeInteractionOutcome('question', 'accepted').label).toBe('Respondida')
    expect(describeInteractionOutcome('approval', 'declined').tone).toBe('alert')
    expect(describeInteractionOutcome('approval', 'failed')).toMatchObject({ label: 'Falló', tone: 'alert' })
    expect(describeInteractionOutcome('approval', 'invalid').label).toBe('Falló')
    expect(describeInteractionOutcome('approval', 'expired')).toMatchObject({ label: 'Caducada', tone: 'idle', icon: 'clock' })
    expect(describeInteractionOutcome('approval', 'withdrawn')).toMatchObject({ label: 'Cancelada', tone: 'idle' })
    expect(describeInteractionOutcome('approval', undefined).label).toBe('Resuelta')
  })
})

describe('interactionPhase', () => {
  const base = { interactionId: 'a', status: 'open', answered: false, pendingId: null, activePromptId: 'a' } as const

  it('lets only the prompt at the head of the queue be answered', () => {
    expect(interactionPhase(base)).toBe('active')
    expect(interactionPhase({ ...base, activePromptId: 'b' })).toBe('queued')
    expect(interactionPhase({ ...base, activePromptId: null })).toBe('active')
  })

  it('reports a submitted or locally pending answer as sending, and a decided prompt as settled', () => {
    expect(interactionPhase({ ...base, answered: true, activePromptId: 'b' })).toBe('sending')
    expect(interactionPhase({ ...base, pendingId: 'a' })).toBe('sending')
    expect(interactionPhase({ ...base, pendingId: 'b' })).toBe('active')
    expect(interactionPhase({ ...base, status: 'settled', answered: true })).toBe('settled')
  })
})

describe('buildClientContext with enriched detail', () => {
  it('attaches failed jobs and annotations for workflow runs', () => {
    const ctx = buildClientContext(
      {
        kind: 'run',
        run: sampleRun,
        detail: {
          totalJobs: 1,
          jobs: [
            {
              id: 1,
              name: 'test',
              url: 'https://github.com/pablo/repo-radar/actions/runs/99/job/1',
              status: 'completed',
              conclusion: 'failure',
              startedAt: null,
              completedAt: null,
              steps: [{ name: 'vitest', number: 2, status: 'completed', conclusion: 'failure' }],
            },
          ],
          annotations: [{ jobName: 'test', path: 'src/a.ts', startLine: 5, level: 'failure', message: 'Boom' }],
        },
      },
      'pablo',
    )

    expect(ctx).toMatchObject({
      kind: 'workflow_run',
      failedJobs: [{ name: 'test', failedSteps: ['vitest'] }],
      annotations: [{ job: 'test', path: 'src/a.ts', line: 5, message: 'Boom' }],
    })
  })

  it('attaches mergeable state, diff stats and failed checks for PRs', () => {
    const ctx = buildClientContext(
      {
        kind: 'pr',
        pr: samplePr,
        detail: {
          body: 'Notes',
          mergeable: 'MERGEABLE',
          headRefName: 'feat/x',
          baseRefName: 'main',
          additions: 40,
          deletions: 5,
          changedFiles: 2,
          totalChecks: 1,
          checks: [{ id: 'chk-1', name: 'build', status: 'COMPLETED', conclusion: 'FAILURE', url: null }],
          files: [{ path: 'src/a.ts', additions: 40, deletions: 5 }],
          comments: [],
        },
      },
      'pablo',
    )

    expect(ctx).toMatchObject({
      kind: 'pull_request',
      mergeable: 'MERGEABLE',
      branch: 'feat/x -> main',
      diffStats: '+40 -5 (2 files)',
      failedChecks: ['build'],
    })
  })
})

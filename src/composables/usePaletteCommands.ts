import type { IconName } from '@/domain/icons'
import { computed, type ComputedRef } from 'vue'
import { useRouter } from 'vue-router'
import { securityMeta, securityText, securityUrl, type SecurityFinding } from '@/domain/health'
import { issueMeta, prMeta, type UiState } from '@/domain/state'
import type { Issue, PullRequest } from '@/domain/types'
import { isMac, openExternal } from '@/platform/tauri'
import { useDashboard } from '@/queries/useDashboard'
import { useAgentStore } from '@/stores/agent'
import { useSettingsStore } from '@/stores/settings'

export type CommandGroup = 'Attention' | 'Navigation' | 'Repositories' | 'Pull requests' | 'Issues' | 'Security' | 'Actions'

export interface Command {
  id: string
  group: CommandGroup
  label: string
  hint?: string
  icon: IconName
  state?: UiState
  secondary?: boolean
  path?: string
  run: () => void
}

const ATTENTION_LIMIT = 3

function uniqueById<T extends { id: string }>(items: T[]): T[] {
  return [...new Map(items.map((item) => [item.id, item])).values()]
}

export function usePaletteCommands(): ComputedRef<Command[]> {
  const router = useRouter()
  const dashboard = useDashboard()
  const agent = useAgentStore()
  const settings = useSettingsStore()

  const navigation: Command[] = [
    { id: 'nav:o', group: 'Navigation', label: 'Ir a Resumen', hint: 'g o', path: '/', icon: 'home', run: () => router.push('/') },
    { id: 'nav:p', group: 'Navigation', label: 'Ir a Pull requests', hint: 'g p', path: '/pulls', icon: 'git-pull-request', run: () => router.push('/pulls') },
    { id: 'nav:a', group: 'Navigation', label: 'Ir a Actions', hint: 'g a', path: '/actions', icon: 'play', run: () => router.push('/actions') },
    { id: 'nav:i', group: 'Navigation', label: 'Ir a Issues', hint: 'g i', path: '/issues', icon: 'issue-opened', run: () => router.push('/issues') },
    { id: 'nav:h', group: 'Navigation', label: 'Ir a Salud', hint: 'g h', path: '/health', icon: 'heartbeat', run: () => router.push('/health') },
    { id: 'nav:d', group: 'Navigation', label: 'Ir a Actividad', hint: 'g d', path: '/activity', icon: 'activity', run: () => router.push('/activity') },
    { id: 'nav:s', group: 'Navigation', label: 'Ir a Ajustes', hint: 'g s', path: '/settings', icon: 'gear', run: () => router.push('/settings') },
    { id: 'act:agent', group: 'Actions', label: 'Abrir o cerrar agente Eve', hint: isMac ? '⌘ J' : 'Ctrl J', icon: 'sparkle-fill', run: () => agent.toggle() },
    { id: 'act:sync', group: 'Actions', label: 'Actualizar ahora', hint: 'R', icon: 'sync', run: () => dashboard.sync() },
  ]

  const prCommand = (p: PullRequest): Command => {
    const meta = prMeta(p)

    return { id: `pr:${p.id}`, group: 'Pull requests', label: p.title, hint: `${p.repo}#${p.number}`, icon: meta.icon, state: meta.state, run: () => openExternal(p.url) }
  }

  const issueCommand = (i: Issue): Command => {
    const meta = issueMeta(i)

    return { id: `issue:${i.id}`, group: 'Issues', label: i.title, hint: `${i.repo}#${i.number}`, icon: meta.icon, state: meta.state, run: () => openExternal(i.url) }
  }

  const securityCommand = (f: SecurityFinding): Command => {
    const meta = securityMeta(f)

    return { id: `sec:${f.nameWithOwner}`, group: 'Security', label: `${f.nameWithOwner} · ${securityText(f)}`, hint: meta.label, icon: meta.icon, state: meta.state, run: () => openExternal(securityUrl(f)) }
  }

  return computed(() => {
    const security = dashboard.visibleSecurityFindings.map(securityCommand)

    const repos = dashboard.visibleRepos.flatMap<Command>((r) => {
      const health = dashboard.healthById.get(r.id)

      return [
        { id: `repo:${r.id}`, group: 'Repositories', label: r.nameWithOwner, hint: health?.label, icon: 'repo', state: health?.state, run: () => openExternal(r.url) },
        { id: `repo:${r.id}:pulls`, group: 'Repositories', secondary: true, label: `${r.nameWithOwner} · Pull requests`, hint: `${r.openPrs} abiertos`, icon: 'git-pull-request', run: () => openExternal(`${r.url}/pulls`) },
        { id: `repo:${r.id}:actions`, group: 'Repositories', secondary: true, label: `${r.nameWithOwner} · Actions`, icon: 'play', run: () => openExternal(`${r.url}/actions`) },
        { id: `repo:${r.id}:issues`, group: 'Repositories', secondary: true, label: `${r.nameWithOwner} · Issues`, hint: `${r.openIssues} abiertos`, icon: 'issue-opened', run: () => openExternal(`${r.url}/issues`) },
      ]
    })

    const prs = uniqueById([...dashboard.reviewRequested, ...dashboard.myPrs, ...dashboard.assignedPrs]).map(prCommand)
    const issues = uniqueById([...dashboard.assignedIssues, ...dashboard.myIssues, ...dashboard.repoIssues]).map(issueCommand)

    const shortcuts = settings.characterShortcuts
      ? navigation
      : navigation.map((cmd) => (cmd.id === 'act:agent' ? cmd : { ...cmd, hint: undefined }))

    const here = router.currentRoute.value.path

    const attention = dashboard.attention.slice(0, ATTENTION_LIMIT).map<Command>((a) => ({
      id: `attention:${a.id}`, group: 'Attention', label: a.detail === a.repo ? a.title : `${a.title}: ${a.detail}`, hint: a.repo, icon: a.icon, state: a.state, run: () => openExternal(a.url),
    }))

    return [...attention, ...shortcuts.filter((cmd) => cmd.path !== here), ...repos, ...prs, ...issues, ...security]
  })
}

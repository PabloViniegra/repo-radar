import { computed, type ComputedRef } from 'vue'
import { useRouter } from 'vue-router'
import { issueMeta, prMeta, type UiState } from '@/domain/state'
import type { Issue, PullRequest } from '@/domain/types'
import { openExternal } from '@/platform/tauri'
import { useDashboardStore } from '@/stores/dashboard'

export type CommandGroup = 'Navigation' | 'Repositories' | 'Pull requests' | 'Issues' | 'Actions'

export interface Command {
  id: string
  group: CommandGroup
  label: string
  hint?: string
  icon: string
  state?: UiState
  run: () => void
}

function uniqueById<T extends { id: string }>(items: T[]): T[] {
  return [...new Map(items.map((item) => [item.id, item])).values()]
}

export function usePaletteCommands(): ComputedRef<Command[]> {
  const router = useRouter()
  const dashboard = useDashboardStore()

  const navigation: Command[] = [
    { id: 'nav:o', group: 'Navigation', label: 'Go to Overview', hint: 'G O', icon: 'home', run: () => router.push('/') },
    { id: 'nav:p', group: 'Navigation', label: 'Go to Pull requests', hint: 'G P', icon: 'git-pull-request', run: () => router.push('/pulls') },
    { id: 'nav:a', group: 'Navigation', label: 'Go to Actions', hint: 'G A', icon: 'play', run: () => router.push('/actions') },
    { id: 'nav:i', group: 'Navigation', label: 'Go to Issues', hint: 'G I', icon: 'issue-opened', run: () => router.push('/issues') },
    { id: 'nav:s', group: 'Navigation', label: 'Go to Settings', hint: 'G S', icon: 'gear', run: () => router.push('/settings') },
    { id: 'act:sync', group: 'Actions', label: 'Refresh now', hint: 'R', icon: 'sync', run: () => dashboard.sync() },
  ]

  const prCommand = (p: PullRequest): Command => {
    const meta = prMeta(p)

    return { id: `pr:${p.id}`, group: 'Pull requests', label: p.title, hint: `${p.repo}#${p.number}`, icon: meta.icon, state: meta.state, run: () => openExternal(p.url) }
  }

  const issueCommand = (i: Issue): Command => {
    const meta = issueMeta(i)

    return { id: `issue:${i.id}`, group: 'Issues', label: i.title, hint: `${i.repo}#${i.number}`, icon: meta.icon, state: meta.state, run: () => openExternal(i.url) }
  }

  return computed(() => {
    const repos = dashboard.visibleRepos.map<Command>((r) => {
      const health = dashboard.healthById.get(r.id)

      return { id: `repo:${r.id}`, group: 'Repositories', label: r.nameWithOwner, hint: health?.label, icon: 'repo', state: health?.state, run: () => openExternal(r.url) }
    })

    const prs = uniqueById([...dashboard.reviewRequested, ...dashboard.myPrs, ...dashboard.assignedPrs]).map(prCommand)
    const issues = uniqueById([...dashboard.assignedIssues, ...dashboard.myIssues, ...dashboard.repoIssues]).map(issueCommand)

    return [...navigation, ...repos, ...prs, ...issues]
  })
}

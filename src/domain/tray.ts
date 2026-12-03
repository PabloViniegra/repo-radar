import type { AttentionItem } from './attention'
import { clockTime } from './time'

export interface TrayInput {
  items: AttentionItem[]
  loaded: boolean
  staleSince: string | null
  incomplete?: boolean
}

export interface TrayStatus {
  count: number
  tooltip: string
  summary: string
}

export function trayStatus({ items, loaded, staleSince, incomplete }: TrayInput): TrayStatus {
  if (!loaded) return { count: 0, tooltip: 'Repo Radar', summary: 'Sin datos todavía' }

  const [top] = items
  const clear = incomplete ? 'Cobertura parcial' : 'Todo en orden'
  const headline = top ? `${top.title} · ${top.repo}` : clear
  const stale = staleSince ? clockTime(staleSince) : null
  const lines = [top ? `Repo Radar: ${items.length} ${items.length === 1 ? 'pendiente' : 'pendientes'}` : `Repo Radar: ${clear.toLowerCase()}`]

  if (top) lines.push(headline)

  if (top && incomplete) lines.push(clear)

  if (stale) lines.push(`Datos de las ${stale}`)

  return { count: items.length, tooltip: lines.join('\n'), summary: stale ? `${headline} (datos de las ${stale})` : headline }
}

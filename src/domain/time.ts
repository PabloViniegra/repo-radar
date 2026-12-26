export function relativeTime(iso: string | null | undefined, reference = Date.now()): string {
  if (!iso) return '—'
  const diff = Math.max(0, reference - new Date(iso).getTime())
  const s = Math.floor(diff / 1000)

  if (s < 45) return 'ahora'
  const m = Math.floor(s / 60)

  if (m < 60) return `hace ${Math.max(1, m)}m`
  const h = Math.floor(m / 60)

  if (h < 24) return `hace ${h}h`
  const d = Math.floor(h / 24)

  if (d < 30) return `hace ${d}d`
  const mo = Math.floor(d / 30)

  if (mo < 12) return `hace ${mo} ${mo === 1 ? 'mes' : 'meses'}`
  const y = Math.max(1, Math.floor(d / 365))

  return `hace ${y} ${y === 1 ? 'año' : 'años'}`
}

export function absoluteTime(iso: string | null | undefined): string {
  if (!iso) return ''

  return new Date(iso).toLocaleString('es', { dateStyle: 'medium', timeStyle: 'short' })
}

export function clockTime(iso: string | null | undefined): string {
  if (!iso) return ''

  return new Date(iso).toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' })
}

export function duration(fromIso: string | null, toIso: string | null, reference = Date.now()): string {
  if (!fromIso) return '—'
  const end = toIso ? new Date(toIso).getTime() : reference

  return formatSeconds((end - new Date(fromIso).getTime()) / 1000)
}

export function formatSeconds(seconds: number): string {
  const total = Math.max(0, Math.round(seconds))
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60

  if (h) return `${h}h ${m}m`

  if (m) return `${m}m ${s}s`

  return `${s}s`
}

export function daysSince(iso: string, reference = Date.now()): number {
  return (reference - new Date(iso).getTime()) / 86_400_000
}

import { describe, expect, it } from 'vitest'
import type { AttentionItem } from './attention'
import { trayStatus } from './tray'

const item = (title: string, repo = 'o/r'): AttentionItem => ({
  id: title, state: 'alert', icon: 'dot', repo, title, detail: repo, url: '', at: null, severity: 0,
})

describe('trayStatus', () => {
  it('stays neutral until the first sync lands', () => {
    expect(trayStatus({ items: [], loaded: false, securityChecked: true, staleSince: null })).toEqual({ count: 0, tooltip: 'Repo Radar', summary: 'Sin datos todavía' })
  })

  it('reports a clear board', () => {
    expect(trayStatus({ items: [], loaded: true, securityChecked: true, staleSince: null })).toEqual({ count: 0, tooltip: 'Repo Radar: todo en orden', summary: 'Todo en orden' })
  })

  it('does not report a clear board when reviews could not be confirmed', () => {
    expect(trayStatus({ items: [], loaded: true, securityChecked: true, staleSince: null, incomplete: true })).toEqual({
      count: 0, tooltip: 'Repo Radar: cobertura parcial', summary: 'Cobertura parcial',
    })
  })

  it('does not report a clear board until security was checked', () => {
    expect(trayStatus({ items: [], loaded: true, securityChecked: false, staleSince: null })).toEqual({
      count: 0, tooltip: 'Repo Radar: comprobando seguridad', summary: 'Comprobando seguridad',
    })
    expect(trayStatus({ items: [], loaded: true, securityChecked: false, incomplete: true, staleSince: null }).summary).toBe('Cobertura parcial')
  })

  it('counts pending items and names the most urgent one', () => {
    const status = trayStatus({ items: [item('CI fallando en main'), item('Revisión pendiente', 'o/x')], loaded: true, securityChecked: true, staleSince: null })

    expect(status).toEqual({ count: 2, tooltip: 'Repo Radar: 2 pendientes\nCI fallando en main · o/r', summary: 'CI fallando en main · o/r' })
  })

  it('says when the data is from a failed sync instead of presenting it as live', () => {
    const status = trayStatus({ items: [item('CI fallando en main')], loaded: true, securityChecked: true, staleSince: '2026-01-01T09:05:00' })

    expect(status.tooltip).toBe('Repo Radar: 1 pendiente\nCI fallando en main · o/r\nDatos de las 09:05')
    expect(status.summary).toBe('CI fallando en main · o/r (datos de las 09:05)')
  })
})

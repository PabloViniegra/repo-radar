/** Thin wrappers around Tauri APIs so components never import plugins directly. */
import { getVersion } from '@tauri-apps/api/app'
import { invoke } from '@tauri-apps/api/core'
import { getCurrentWindow } from '@tauri-apps/api/window'
import { openUrl } from '@tauri-apps/plugin-opener'
import { isPermissionGranted, requestPermission, sendNotification } from '@tauri-apps/plugin-notification'
import { check } from '@tauri-apps/plugin-updater'
import { relaunch } from '@tauri-apps/plugin-process'
import { safeExternalUrl } from '@/domain/peek'
import type { TrayStatus } from '@/domain/tray'

export const isMac = /Mac/i.test(navigator.userAgent)

export function openExternal(url: string): void {
  const safe = safeExternalUrl(url)

  if (!safe) return

  openUrl(safe).catch((err) => console.error('[opener]', err))
}

export const appWindow = {
  minimize: () => getCurrentWindow().minimize(),
  toggleMaximize: () => getCurrentWindow().toggleMaximize(),
  close: () => getCurrentWindow().close(),
}

export type NotificationPermissionState = 'granted' | 'denied' | 'unknown'

export async function checkNotificationPermission(request = false): Promise<NotificationPermissionState> {
  try {
    const granted = await isPermissionGranted()

    if (granted) return 'granted'

    if (!request) return 'denied'

    return (await requestPermission()) === 'granted' ? 'granted' : 'denied'
  } catch {
    return 'unknown'
  }
}

export async function notify(title: string, body: string): Promise<void> {
  try {
    // Permission is requested from Settings; prompting here would interrupt a background sync.
    if (await isPermissionGranted()) sendNotification({ title, body })
  } catch (err) {
    console.warn('[notification]', err)
  }
}

export const appVersion = getVersion

export async function setTrayStatus(status: TrayStatus): Promise<void> {
  try {
    await invoke('tray_set_status', { ...status })
  } catch (err) {
    console.warn('[tray]', err)
  }
}

export interface DownloadProgress {
  downloaded: number
  total: number | null
}

export interface AppUpdate {
  version: string
  install: (onProgress: (progress: DownloadProgress) => void) => Promise<void>
}

// The updater plugin verifies the bundle signature against the pubkey in tauri.conf.json before installing.
export async function checkForUpdate(): Promise<AppUpdate | null> {
  if (import.meta.env.DEV) return null

  const update = await check()

  if (!update) return null

  return {
    version: update.version,
    install: async (onProgress) => {
      let downloaded = 0
      let total: number | null = null

      await update.downloadAndInstall((event) => {
        if (event.event === 'Started') total = event.data.contentLength ?? null

        if (event.event === 'Progress') downloaded += event.data.chunkLength

        onProgress({ downloaded, total })
      })

      await relaunch()
    },
  }
}

export interface DeviceCode {
  device_code: string
  user_code: string
  verification_uri: string
  expires_in: number
  interval: number
}

export type PollResult =
  | { status: 'pending' }
  | { status: 'slow_down'; interval: number }
  | { status: 'success' }
  | { status: 'expired' }
  | { status: 'denied' }

export const authCommands = {
  getToken: () => invoke<string | null>('auth_get_token'),
  setToken: (token: string) => invoke<void>('auth_set_token', { token }),
  logout: () => invoke<void>('auth_logout'),
  deviceStart: (clientId: string, scope: string) => invoke<DeviceCode>('auth_device_start', { clientId, scope }),
  devicePoll: (clientId: string, deviceCode: string) =>
    invoke<PollResult>('auth_device_poll', { clientId, deviceCode }),
}

export const eveCommands = {
  getToken: () => invoke<string | null>('eve_get_token'),
  setToken: (token: string) => invoke<void>('eve_set_token', { token }),
  deleteToken: () => invoke<void>('eve_delete_token'),
  proxyUrl: (targetUrl: string) => invoke<string>('eve_proxy_url', { targetUrl }),
}

import { computed, ref } from 'vue'
import { normalizeEveUrl } from '@/domain/eve'
import { useAgentStore } from '@/stores/agent'
import { useSettingsStore } from '@/stores/settings'

export function useEveConnect(onConnected: () => void) {
  const settings = useSettingsStore()
  const agent = useAgentStore()

  const urlInput = ref(settings.eveUrl)
  const keyInput = ref('')
  const connecting = ref(false)
  const failure = ref<string | null>(null)

  const urlValid = computed(() => Boolean(normalizeEveUrl(urlInput.value)))

  async function connect(): Promise<void> {
    const url = normalizeEveUrl(urlInput.value)

    if (connecting.value || !url) return

    connecting.value = true
    failure.value = null
    const key = keyInput.value.trim()
    failure.value = await tryConnect(url, key)
    connecting.value = false

    if (!failure.value) onConnected()
  }

  // Nothing is saved until the server answers, so a failed attempt leaves the working connection alone.
  async function tryConnect(url: string, key: string): Promise<string | null> {
    const health = await agent.checkConnection(url, key ? { key, requireAuth: true } : {})

    if (!health.ok) return health.message

    if (key && !(await agent.saveToken(key, url))) return agent.tokenError

    settings.eveUrl = url
    settings.eveConnected = true

    return null
  }

  return { urlInput, keyInput, connecting, failure, urlValid, connect }
}

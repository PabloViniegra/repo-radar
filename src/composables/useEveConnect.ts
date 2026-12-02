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
    const withKey = Boolean(keyInput.value.trim())

    if (withKey && !(await agent.saveToken(keyInput.value))) {
      failure.value = agent.tokenError
      connecting.value = false

      return
    }

    settings.eveUrl = url
    const health = await agent.checkConnection(url, { requireAuth: withKey })
    connecting.value = false

    if (health.ok) onConnected()
    else failure.value = health.message
  }

  return { urlInput, keyInput, connecting, failure, urlValid, connect }
}

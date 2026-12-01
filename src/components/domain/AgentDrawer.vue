<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import AppButton from '@/components/ui/AppButton.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import AgentDrawerSession from './AgentDrawerSession.vue'
import { drawerIn, drawerOut, transitionHooks } from '@/animations'
import { usePalette } from '@/composables/usePalette'
import { normalizeEveUrl } from '@/domain/eve'
import { useAgentStore } from '@/stores/agent'
import { useSettingsStore } from '@/stores/settings'

const router = useRouter()
const agentStore = useAgentStore()
const settings = useSettingsStore()
const palette = usePalette()

const drawerTransition = transitionHooks(drawerIn, drawerOut)
const targetUrl = computed(() => normalizeEveUrl(settings.eveUrl))
const resolved = ref<{ target: string; proxy: string } | null>(null)

watch(
  targetUrl,
  async (next, _, onCleanup) => {
    let cancelled = false
    onCleanup(() => {
      cancelled = true
    })

    resolved.value = null

    if (!next) return
    const proxy = await agentStore.resolveBaseUrl(next)

    if (!cancelled && proxy) resolved.value = { target: next, proxy }
  },
  { immediate: true },
)

function onKeydown(e: KeyboardEvent): void {
  if (e.defaultPrevented || palette.open.value) return

  if (e.key === 'Escape' && agentStore.open) {
    e.preventDefault()
    agentStore.hide()
  }
}

function goToSettings(): void {
  agentStore.hide()
  router.push('/settings')
}

onMounted(() => {
  void agentStore.initToken()
  window.addEventListener('keydown', onKeydown)
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeydown)
})
</script>

<template>
  <Transition v-bind="drawerTransition">
    <aside v-if="agentStore.open" :class="$style.drawer" aria-label="Agente Eve">
      <AgentDrawerSession v-if="resolved" :key="`${resolved.target}|${resolved.proxy}`" :base-url="resolved.proxy" :session-key="resolved.target" />
      <div v-else-if="!targetUrl" :class="$style.unconfigured">
        <EmptyState
          icon="plug"
          title="Agente Eve sin configurar"
          description="Configura la URL de tu despliegue de Eve en Ajustes para empezar."
        >
          <AppButton variant="primary" icon="gear" @click="goToSettings">Ir a Ajustes</AppButton>
        </EmptyState>
      </div>
    </aside>
  </Transition>
</template>

<style module>
.drawer {
  width: 400px;
  max-width: 45vw;
  min-width: 320px;
  flex-shrink: 0;
  height: 100%;
  border-left: 1px solid var(--color-border);
  background: var(--color-background);
  display: flex;
  flex-direction: column;
}
.unconfigured {
  display: flex;
  align-items: center;
  justify-content: center;
  flex: 1;
  padding: var(--space-4);
}
</style>

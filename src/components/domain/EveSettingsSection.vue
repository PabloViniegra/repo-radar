<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import AppButton from '@/components/ui/AppButton.vue'
import EveKeyField from '@/components/domain/EveKeyField.vue'
import StatusDot from '@/components/ui/StatusDot.vue'
import { useEveOnboarding } from '@/composables/useOverlays'
import { DEFAULT_EVE_URL, normalizeEveUrl } from '@/domain/eve'
import type { EveHealthStatus } from '@/services/eve/client'
import { useAgentStore } from '@/stores/agent'
import { useSettingsStore } from '@/stores/settings'

const settings = useSettingsStore()
const agent = useAgentStore()
const eveOnboarding = useEveOnboarding()

const testing = ref(false)
const expanded = ref(false)
const health = ref<EveHealthStatus | null>(null)

const urlValid = computed(() => Boolean(normalizeEveUrl(settings.eveUrl)))
const urlDescribedBy = computed(() => (urlValid.value ? 'eve-url-hint' : 'eve-url-hint eve-url-error'))

const summaryText = computed(() => {
  if (health.value?.ok) return health.value.agentName ? `Conectado · ${health.value.agentName}` : 'Conectado'

  if (agent.foreignKeyOrigin) return 'La clave guardada es de otro servidor'

  if (agent.hasToken) return 'Clave guardada en el llavero'

  if (settings.eveUrl !== DEFAULT_EVE_URL) return 'Servidor personalizado'

  return 'Opcional · servidor por defecto'
})

async function handleTest(): Promise<void> {
  const url = settings.eveUrl
  testing.value = true
  health.value = null
  const result = await agent.checkConnection(url)
  testing.value = false

  if (settings.eveUrl !== url) return

  health.value = result

  if (result.ok) settings.eveConnected = true
}

function resetUrl(): void {
  settings.eveUrl = DEFAULT_EVE_URL
}

watch(() => settings.eveUrl, () => {
  health.value = null
})

watch(
  [urlValid, () => agent.tokenError],
  ([valid, err]) => {
    if (!valid || err) expanded.value = true
  },
  { immediate: true },
)

onMounted(() => {
  void agent.initToken()
})
</script>
<template>
  <section class="section">
    <div class="section-header">
      <h2 class="t-headline-md">Agente Eve</h2>
      <AppButton size="sm" variant="ghost" icon="sparkle-fill" @click="agent.show()">Abrir panel</AppButton>
    </div>

    <div class="panel">
      <div class="list">
        <div :class="$style.row">
          <div :class="$style.copy">
            <span>Asistente opcional para analizar PRs y fallos de CI</span>
            <span class="t-caption subtle" :class="$style.status">
              <StatusDot v-if="health?.ok || (agent.hasToken && !agent.foreignKeyOrigin)" state="ok" />
              {{ summaryText }}
            </span>
          </div>
          <AppButton size="sm" variant="secondary" :aria-expanded="expanded" aria-controls="eve-config-panel" @click="expanded = !expanded">
            {{ expanded ? 'Ocultar' : 'Configurar' }}
          </AppButton>
        </div>
        <div v-if="expanded" id="eve-config-panel" :class="$style.fields">
          <div :class="$style.field">
            <label for="eve-deploy-url">Dirección del servidor</label>
            <p id="eve-url-hint" class="t-caption subtle">Servidor de Eve con el que conversa el panel del asistente.</p>
            <div :class="$style['input-row']">
              <input id="eve-deploy-url" v-model="settings.eveUrl" type="url" :aria-invalid="!urlValid" :aria-describedby="urlDescribedBy" :class="$style.input" :placeholder="DEFAULT_EVE_URL" spellcheck="false" />
              <AppButton v-if="settings.eveUrl !== DEFAULT_EVE_URL" size="sm" variant="ghost" @click="resetUrl">Restablecer</AppButton>
            </div>
            <span v-if="!urlValid" id="eve-url-error" class="t-caption" :class="$style.err" role="alert">Usa una dirección https:// o http://localhost válida.</span>
          </div>

          <EveKeyField @changed="health = null" />
          <div :class="$style.footer">
            <AppButton size="sm" variant="ghost" aria-haspopup="dialog" @click="eveOnboarding.show()">Guía de configuración</AppButton>
            <AppButton size="sm" variant="secondary" icon="plug" :disabled="testing || !urlValid" @click="handleTest">
              {{ testing ? 'Probando…' : 'Probar conexión' }}
            </AppButton>
            <span class="t-caption" role="status">
              <span v-if="health?.ok" :class="$style.ok">
                <StatusDot state="ok" />
                Conectado{{ health.agentName ? ` · ${health.agentName}` : '' }}{{ health.version ? ` v${health.version}` : '' }}
              </span>
              <span v-else-if="health && !health.ok" :class="$style.err">{{ health.message }}</span>
            </span>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<style module>
.row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-4);
  padding: var(--space-3);
}
.copy,
.fields,
.field {
  display: flex;
  flex-direction: column;
}
.copy {
  gap: 2px;
  min-width: 0;
}
.status,
.ok {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
}
.fields {
  gap: var(--space-4);
  padding: var(--space-4) var(--space-3) var(--space-3);
}
.field {
  gap: var(--space-2);
}
.footer {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  flex-wrap: wrap;
}
.input-row {
  display: flex;
  align-items: center;
  gap: var(--space-2);
}
.input {
  flex: 1;
  min-width: 0;
  height: 34px;
  padding: 0 var(--space-3);
  border: 0;
  border-radius: var(--radius-md);
  background: var(--color-surface-sunken);
  box-shadow: var(--shadow-control);
  color: var(--color-text);
  font-size: var(--type-body-size);
}
.ok {
  color: var(--color-state-ok);
}
.err {
  color: var(--color-state-alert);
}
</style>

<script setup lang="ts">
import { computed, nextTick, onMounted, ref, useTemplateRef, watch } from 'vue'
import AppButton from '@/components/ui/AppButton.vue'
import StatusDot from '@/components/ui/StatusDot.vue'
import { useEveOnboarding } from '@/composables/useEveOnboarding'
import { DEFAULT_EVE_URL, normalizeEveUrl } from '@/domain/eve'
import { checkEveHealth, type EveHealthStatus } from '@/services/eve/client'
import { useAgentStore } from '@/stores/agent'
import { useSettingsStore } from '@/stores/settings'

const settings = useSettingsStore()
const agent = useAgentStore()
const eveOnboarding = useEveOnboarding()

const tokenInput = ref('')
const savingToken = ref(false)
const confirmingClear = ref(false)
const testing = ref(false)
const expanded = ref(false)
const health = ref<EveHealthStatus | null>(null)

const clearCancelWrap = useTemplateRef<HTMLElement>('clearCancelWrap')
const clearTriggerWrap = useTemplateRef<HTMLElement>('clearTriggerWrap')
const tokenField = useTemplateRef<HTMLInputElement>('tokenField')

const urlValid = computed(() => Boolean(normalizeEveUrl(settings.eveUrl)))
const urlDescribedBy = computed(() => (urlValid.value ? 'eve-url-hint' : 'eve-url-hint eve-url-error'))

const summaryText = computed(() => {
  if (health.value?.ok) return health.value.agentName ? `Conectado · ${health.value.agentName}` : 'Conectado'

  if (agent.hasToken) return 'Clave guardada en el llavero'

  if (settings.eveUrl !== DEFAULT_EVE_URL) return 'Servidor personalizado'

  return 'Opcional · servidor por defecto'
})

async function handleSaveToken(): Promise<void> {
  if (savingToken.value || !tokenInput.value.trim()) return

  confirmingClear.value = false
  savingToken.value = true
  const ok = await agent.saveToken(tokenInput.value)
  savingToken.value = false

  if (ok) {
    tokenInput.value = ''
    health.value = null
  }
}

async function openClearConfirm(): Promise<void> {
  confirmingClear.value = true
  await nextTick()
  clearCancelWrap.value?.querySelector('button')?.focus()
}

async function cancelClearConfirm(): Promise<void> {
  confirmingClear.value = false
  await nextTick()
  clearTriggerWrap.value?.querySelector('button')?.focus()
}

async function handleClearToken(): Promise<void> {
  if (savingToken.value) return

  savingToken.value = true
  await agent.clearToken()
  savingToken.value = false
  confirmingClear.value = false
  health.value = null
  await nextTick()

  if (agent.hasToken) clearTriggerWrap.value?.querySelector('button')?.focus()
  else tokenField.value?.focus()
}

async function handleTest(): Promise<void> {
  testing.value = true
  health.value = null
  const baseUrl = await agent.resolveBaseUrl(settings.eveUrl)
  health.value = await checkEveHealth(baseUrl, () => agent.readToken())
  testing.value = false
}

function resetUrl(): void {
  settings.eveUrl = DEFAULT_EVE_URL
  health.value = null
}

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
              <StatusDot v-if="health?.ok || agent.hasToken" state="ok" />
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

          <div :class="$style.field">
            <div :class="$style['token-head']">
              <label for="eve-api-token">Clave de acceso</label>
              <span v-if="agent.hasToken" class="t-caption" :class="$style.saved"><StatusDot state="ok" /> Guardada</span>
            </div>
            <p id="eve-token-hint" class="t-caption subtle">Solo necesaria si tu servidor es privado. Se guarda cifrada en el llavero del sistema.</p>

            <form :class="$style['input-row']" @submit.prevent="handleSaveToken">
              <input id="eve-api-token" ref="tokenField" v-model="tokenInput" type="password" name="eve-api-token" aria-describedby="eve-token-hint" :class="$style.input" :placeholder="agent.hasToken ? 'Pegar nueva clave para reemplazar…' : 'Opcional si el servidor es público'" autocomplete="off" />
              <AppButton type="submit" size="sm" variant="secondary" :disabled="savingToken || !tokenInput.trim()">Guardar</AppButton>
              <span v-if="agent.hasToken && !confirmingClear" ref="clearTriggerWrap">
                <AppButton size="sm" variant="ghost" :disabled="savingToken" @click="openClearConfirm">Eliminar…</AppButton>
              </span>
            </form>

            <div v-if="confirmingClear" :class="$style.confirm" @keydown.esc.stop="cancelClearConfirm">
              <span class="t-body-sm muted">Elimina la clave de Eve del llavero del sistema.</span>
              <span ref="clearCancelWrap">
                <AppButton size="sm" variant="ghost" :disabled="savingToken" @click="cancelClearConfirm">Cancelar</AppButton>
              </span>
              <AppButton size="sm" variant="danger" :disabled="savingToken" @click="handleClearToken">
                {{ savingToken ? 'Eliminando…' : 'Eliminar' }}
              </AppButton>
            </div>
            <span v-if="agent.tokenError" class="t-caption" :class="$style.err" role="alert">{{ agent.tokenError }}</span>
          </div>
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
.saved,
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
.token-head,
.footer,
.confirm {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  flex-wrap: wrap;
}
.footer,
.confirm {
  justify-content: flex-start;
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
.saved,
.ok {
  color: var(--color-state-ok);
}
.err {
  color: var(--color-state-alert);
}
</style>

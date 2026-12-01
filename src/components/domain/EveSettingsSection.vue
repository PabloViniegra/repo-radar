<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import AppButton from '@/components/ui/AppButton.vue'
import StatusDot from '@/components/ui/StatusDot.vue'
import { DEFAULT_EVE_URL, normalizeEveUrl } from '@/domain/eve'
import { checkEveHealth, type EveHealthStatus } from '@/services/eve/client'
import { useAgentStore } from '@/stores/agent'
import { useSettingsStore } from '@/stores/settings'

const settings = useSettingsStore()
const agent = useAgentStore()

const tokenInput = ref('')
const savingToken = ref(false)
const testing = ref(false)
const health = ref<EveHealthStatus | null>(null)

const urlValid = computed(() => Boolean(normalizeEveUrl(settings.eveUrl)))

async function handleSaveToken(): Promise<void> {
  if (!tokenInput.value.trim()) return
  savingToken.value = true
  const ok = await agent.saveToken(tokenInput.value)
  savingToken.value = false

  if (ok) {
    tokenInput.value = ''
    health.value = null
  }
}

async function handleClearToken(): Promise<void> {
  savingToken.value = true
  await agent.clearToken()
  savingToken.value = false
  health.value = null
}

async function handleTest(): Promise<void> {
  testing.value = true
  const baseUrl = await agent.resolveBaseUrl(settings.eveUrl)
  health.value = await checkEveHealth(baseUrl, () => agent.readToken())
  testing.value = false
}

function resetUrl(): void {
  settings.eveUrl = DEFAULT_EVE_URL
  health.value = null
}

onMounted(() => {
  void agent.initToken()
})
</script>

<template>
  <section class="card" :class="$style.group">
    <div :class="$style.head">
      <h2 class="t-title">Agente Eve</h2>
      <AppButton size="sm" variant="ghost" icon="sparkle-fill" @click="agent.show()">Abrir panel</AppButton>
    </div>

    <label :class="$style.field">
      <span>
        URL del despliegue
        <span class="t-caption subtle" :class="$style.block">Instancia de Eve que expone /eve/v1/*</span>
      </span>
      <div :class="$style['input-row']">
        <input
          v-model="settings.eveUrl"
          type="url"
          :class="$style.input"
          :placeholder="DEFAULT_EVE_URL"
          spellcheck="false"
        />
        <AppButton v-if="settings.eveUrl !== DEFAULT_EVE_URL" size="sm" variant="ghost" @click="resetUrl">Restablecer</AppButton>
      </div>
      <span v-if="!urlValid" class="t-caption" :class="$style.err">Usa una URL https:// o http://localhost válida.</span>
    </label>

    <div :class="$style.field">
      <div :class="$style['token-head']">
        <span>
          Token Bearer / API key
          <span class="t-caption subtle" :class="$style.block">Se guarda cifrado en el llavero del sistema, nunca en localStorage</span>
        </span>
        <span v-if="agent.hasToken" class="t-caption" :class="$style.saved">
          <StatusDot state="open" /> Guardado
        </span>
      </div>

      <form :class="$style['input-row']" @submit.prevent="handleSaveToken">
        <input
          v-model="tokenInput"
          type="password"
          :class="$style.input"
          :placeholder="agent.hasToken ? 'Pegar nuevo token para reemplazar…' : 'Opcional si el despliegue es público'"
          autocomplete="off"
        />
        <AppButton type="submit" size="sm" variant="secondary" :disabled="savingToken || !tokenInput.trim()">Guardar</AppButton>
        <AppButton v-if="agent.hasToken" size="sm" variant="ghost" :disabled="savingToken" @click="handleClearToken">Eliminar</AppButton>
      </form>
      <span v-if="agent.tokenError" class="t-caption" :class="$style.err">{{ agent.tokenError }}</span>
    </div>

    <div :class="$style.footer">
      <AppButton size="sm" variant="secondary" icon="plug" :disabled="testing || !urlValid" @click="handleTest">
        {{ testing ? 'Probando…' : 'Probar conexión' }}
      </AppButton>
      <span v-if="health?.ok" class="t-caption" :class="$style.ok">
        <StatusDot state="open" />
        Conectado{{ health.agentName ? ` · ${health.agentName}` : '' }}{{ health.version ? ` v${health.version}` : '' }}
      </span>
      <span v-else-if="health && !health.ok" class="t-caption" :class="$style.err">
        {{ health.message }}
      </span>
    </div>
  </section>
</template>

<style module>
.group {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  padding: var(--space-4);
  margin-top: var(--space-4);
}
.head,
.token-head,
.footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
}
.footer {
  justify-content: flex-start;
}
.field {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}
.block {
  display: block;
}
.input-row {
  display: flex;
  align-items: center;
  gap: var(--space-2);
}
.input {
  flex: 1;
  height: 32px;
  padding: 0 var(--space-2);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-background);
  color: var(--color-text);
  font-size: var(--type-body-sm-size);
}
.input:focus {
  outline: none;
  border-color: var(--color-focus);
}
.saved,
.ok {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  color: var(--color-state-open);
}
.err {
  color: var(--color-state-closed);
}
</style>

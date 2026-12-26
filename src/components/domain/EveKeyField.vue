<script setup lang="ts">
import { computed, nextTick, ref, useTemplateRef } from 'vue'
import AppButton from '@/components/ui/AppButton.vue'
import StatusDot from '@/components/ui/StatusDot.vue'
import { normalizeEveUrl } from '@/domain/eve'
import { useAgentStore } from '@/stores/agent'
import { useSettingsStore } from '@/stores/settings'

const emit = defineEmits<{ changed: [] }>()

const settings = useSettingsStore()
const agent = useAgentStore()

const tokenInput = ref('')
const savingToken = ref(false)
const confirmingClear = ref(false)

const clearCancelWrap = useTemplateRef<HTMLElement>('clearCancelWrap')
const clearTriggerWrap = useTemplateRef<HTMLElement>('clearTriggerWrap')
const tokenField = useTemplateRef<HTMLInputElement>('tokenField')

const urlValid = computed(() => Boolean(normalizeEveUrl(settings.eveUrl)))

async function handleSaveToken(): Promise<void> {
  if (savingToken.value || !tokenInput.value.trim() || !urlValid.value) return

  confirmingClear.value = false
  savingToken.value = true
  const ok = await agent.saveToken(tokenInput.value, settings.eveUrl)
  savingToken.value = false

  if (ok) {
    tokenInput.value = ''
    emit('changed')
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
  emit('changed')
  await nextTick()

  if (agent.hasToken) clearTriggerWrap.value?.querySelector('button')?.focus()
  else tokenField.value?.focus()
}
</script>

<template>
  <div :class="$style.field">
    <div :class="$style['token-head']">
      <label for="eve-api-token">Clave de acceso</label>
      <span v-if="agent.hasToken && !agent.foreignKeyOrigin" class="t-caption" :class="$style.saved"><StatusDot state="ok" /> Guardada</span>
    </div>
    <p id="eve-token-hint" class="t-caption subtle">Solo necesaria si tu servidor es privado. Se guarda cifrada en el llavero del sistema y solo se envía al servidor con el que la guardaste.</p>
    <p v-if="agent.foreignKeyOrigin" class="t-caption" role="status">La clave guardada es de {{ agent.foreignKeyOrigin }}, así que no se envía a este servidor. Si necesita una, pégala aquí.</p>

    <form :class="$style['input-row']" @submit.prevent="handleSaveToken">
      <input id="eve-api-token" ref="tokenField" v-model="tokenInput" type="password" name="eve-api-token" aria-describedby="eve-token-hint" :class="$style.input" :placeholder="agent.hasToken ? 'Pegar nueva clave para reemplazar…' : 'Opcional si el servidor es público'" autocomplete="off" />
      <AppButton type="submit" size="sm" variant="secondary" :disabled="savingToken || !tokenInput.trim() || !urlValid">Guardar</AppButton>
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
</template>

<style module>
.field {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}
.token-head,
.confirm {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  flex-wrap: wrap;
}
.token-head {
  justify-content: space-between;
}
.saved {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  color: var(--color-state-ok);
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
.err {
  color: var(--color-state-alert);
}
</style>

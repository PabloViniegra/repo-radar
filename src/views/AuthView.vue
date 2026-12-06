<script setup lang="ts">
import { ref, useTemplateRef } from 'vue'
import { pulse, useAnimation } from '@/animations'
import AppButton from '@/components/ui/AppButton.vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import CopyButton from '@/components/domain/CopyButton.vue'
import { OAUTH_SCOPES, useAuthStore } from '@/stores/auth'
import { useSettingsStore } from '@/stores/settings'
import { openExternal } from '@/platform/tauri'

const auth = useAuthStore()
const settings = useSettingsStore()

const mode = ref<'device' | 'token'>(settings.clientId ? 'device' : 'token')
const pat = ref('')
const busy = ref(false)
const patMissing = ref(false)
const patField = useTemplateRef<HTMLInputElement>('patField')
const pulseDot = useTemplateRef<HTMLElement>('pulseDot')

useAnimation(pulseDot, (el, reduced) => {
  if (!reduced) pulse(el)
})

const PAT_URL =
  'https://github.com/settings/tokens/new?description=Repo%20Radar&scopes=repo,read:org'

async function submitToken() {
  patMissing.value = !pat.value.trim()

  if (patMissing.value) {
    patField.value?.focus()

    return
  }

  busy.value = true
  await auth.signInWithToken(pat.value)
  busy.value = false
}
</script>

<template>
  <div :class="$style.auth">
    <div class="panel" :class="$style.panel">
      <div :class="$style.head">
        <span :class="$style.mark" aria-hidden="true" />
        <h1 class="t-headline-md">Conectar con GitHub</h1>
        <p class="t-body-sm muted">
          Repo Radar lee tus repositorios, pull requests, issues y ejecuciones de Actions. Tu token se guarda solo en el llavero del sistema.
        </p>
      </div>

      <div v-if="auth.error" class="t-body-sm" :class="$style.error" role="alert">
        <AppIcon name="alert" :size="14" />
        <div>
          <p>{{ auth.error.message }}</p>
          <details v-if="auth.error.detail" :class="$style.detail">
            <summary>Detalles</summary>
            <p class="t-mono selectable">{{ auth.error.detail }}</p>
          </details>
        </div>
      </div>
      <template v-if="mode === 'device'">
        <div v-if="auth.device" :class="$style.device">
          <p class="t-body-sm muted">Introduce este código en github.com</p>
          <CopyButton class="t-mono selectable" :class="$style.code" :text="auth.device.user_code" label="Copiar código" :icon-size="16">
            {{ auth.device.user_code }}
          </CopyButton>
          <div :class="$style['row-actions']">
            <AppButton variant="secondary" icon="link-external" @click="openExternal(auth.device.verification_uri)">
              Abrir github.com/login/device
            </AppButton>
            <AppButton variant="ghost" @click="auth.cancelDeviceFlow()">Cancelar</AppButton>
          </div>
          <p class="t-caption subtle" :class="$style.waiting"><span ref="pulseDot" :class="$style.pulse" /> Esperando autorización…</p>
        </div>
        <template v-else>
          <label :class="$style.field">
            <span class="t-caption muted">Client ID de la OAuth App</span>
            <input v-model.trim="settings.clientId" name="oauth-client-id" autocomplete="off" class="t-mono" :class="$style.input" placeholder="Ov23li…" spellcheck="false" />
          </label>
          <AppButton variant="primary" size="lg" icon="mark-github" :disabled="!settings.clientId" @click="auth.startDeviceFlow(settings.clientId)">
            Continuar con GitHub
          </AppButton>
          <p class="t-caption subtle">Permisos solicitados: <span class="t-mono">{{ OAUTH_SCOPES }}</span></p>
        </template>
        <button class="t-body-sm" :class="$style.switch" @click="mode = 'token'">Usar un token de acceso personal</button>
      </template>
      <template v-else>
        <form :class="$style.token" @submit.prevent="submitToken">
          <label :class="$style.field">
            <span class="t-caption muted">Token de acceso personal</span>
            <input ref="patField" v-model="pat" name="github-token" class="t-mono" :class="$style.input" type="password" placeholder="ghp_… o github_pat_…" autocomplete="off" spellcheck="false" :aria-invalid="patMissing" :aria-describedby="patMissing ? 'pat-error' : undefined" @input="patMissing = false" />
            <span v-if="patMissing" id="pat-error" class="t-caption" :class="$style['field-error']" role="alert">Pega un token para continuar.</span>
          </label>
          <AppButton type="submit" variant="primary" size="lg" :disabled="busy" :aria-busy="busy">
            {{ busy ? 'Verificando…' : 'Conectar' }}
          </AppButton>
        </form>
        <p class="t-caption subtle">
          Token clásico con <span class="t-mono">repo</span> y <span class="t-mono">read:org</span>, o un token detallado con lectura en
          Actions, Commit statuses, Issues, Metadata y Pull requests.
        </p>
        <div :class="$style.links">
          <button class="t-body-sm" :class="$style.switch" @click="openExternal(PAT_URL)">Crear un token en GitHub</button>
          <button class="t-body-sm" :class="$style.switch" @click="mode = 'device'">Usar código de dispositivo</button>
        </div>
      </template>
    </div>
  </div>
</template>

<style module>
.auth {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
  padding: var(--space-6);
  overflow-y: auto;
}
.panel {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  width: 400px;
  padding: var(--space-8) var(--space-6);
}
.head {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}
.mark {
  width: 28px;
  height: 28px;
  margin-bottom: var(--space-2);
  border-radius: var(--radius-full);
  border: 2px solid var(--color-text);
  background: radial-gradient(circle, var(--color-text) 0 3px, transparent 3.5px);
}
.error {
  display: flex;
  align-items: flex-start;
  gap: var(--space-2);
  padding: var(--space-2) var(--space-3);
  border-radius: var(--radius-lg);
  background: var(--color-state-alert-container);
  color: var(--color-state-alert);
}
.error > :first-child {
  flex-shrink: 0;
  margin-top: 3px;
}
.detail {
  margin-top: var(--space-1);
}
.detail summary {
  cursor: pointer;
  width: fit-content;
}
.detail :global(.t-mono) {
  margin-top: var(--space-1);
  overflow-wrap: anywhere;
}
.field {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
}
.field-error {
  color: var(--color-state-alert);
}
.input {
  height: 36px;
  padding: 0 var(--space-3);
  border: 0;
  border-radius: var(--radius-full);
  background: var(--color-surface-sunken);
  box-shadow: var(--shadow-control);
  user-select: text;
}
.token {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}
.device {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-3);
}
.code {
  display: inline-flex;
  align-items: center;
  gap: var(--space-3);
  padding: var(--space-2) var(--space-4);
  border-radius: var(--radius-xl);
  background: var(--color-surface-sunken);
  box-shadow: var(--shadow-sunken);
  font-size: var(--type-display-size);
  line-height: var(--type-display-line);
  letter-spacing: 0.08em;
}
.code:hover {
  color: var(--color-primary);
}
.row-actions,
.links {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
}
.links {
  justify-content: space-between;
}
.waiting {
  display: flex;
  align-items: center;
  gap: var(--space-2);
}
.pulse {
  width: 8px;
  height: 8px;
  border-radius: var(--radius-full);
  background: var(--color-state-caution);
}
.switch {
  align-self: flex-start;
  padding: 0;
  border: 0;
  background: none;
  color: var(--color-text-muted);
  text-decoration: underline;
  text-underline-offset: 3px;
}
.switch:hover {
  color: var(--color-text);
}
</style>

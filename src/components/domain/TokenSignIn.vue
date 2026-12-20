<script setup lang="ts">
import { computed, ref, useTemplateRef } from 'vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import { REQUIRED_SCOPES, isFineGrainedToken } from '@/domain/tokens'
import { openExternal } from '@/platform/tauri'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()

const pat = ref('')
const busy = ref(false)
const patMissing = ref(false)
const rejected = ref(false)
const patField = useTemplateRef<HTMLInputElement>('patField')

const fineGrained = computed(() => isFineGrainedToken(pat.value))

const describedBy = computed(() => {
  if (patMissing.value) return 'pat-error'

  return [rejected.value && 'auth-error', fineGrained.value && 'pat-scope'].filter(Boolean).join(' ') || undefined
})

const PAT_URL = `https://github.com/settings/tokens/new?description=Repo%20Radar&scopes=${REQUIRED_SCOPES.join(',')}`

async function submitToken() {
  if (busy.value) return

  patMissing.value = !pat.value.trim()

  if (patMissing.value) {
    patField.value?.focus()

    return
  }

  busy.value = true
  await auth.signInWithToken(pat.value)
  busy.value = false
  rejected.value = auth.error !== null

  if (rejected.value) patField.value?.focus()
}

function onInput() {
  patMissing.value = false
  rejected.value = false
}
</script>

<template>
  <ol :class="$style.steps">
    <li :class="$style.step">
      <span class="t-caption" :class="$style.num" aria-hidden="true">1</span>
      <div :class="$style.body">
        <AppButton variant="secondary" icon="link-external" @click="openExternal(PAT_URL)">Crear token en GitHub</AppButton>
        <p class="t-caption subtle">
          Token clásico con <span class="t-mono">repo</span> y <span class="t-mono">read:org</span>, ya marcados. Elige la caducidad y pulsa Generate token.
        </p>
      </div>
    </li>
    <li :class="$style.step">
      <span class="t-caption" :class="$style.num" aria-hidden="true">2</span>
      <form :class="[$style.body, $style.form]" @submit.prevent="submitToken">
        <label :class="$style.field">
          <span class="t-caption muted">Pega el token</span>
          <input ref="patField" v-model="pat" name="github-token" class="t-mono" :class="$style.input" type="password" placeholder="ghp_…" autocomplete="off" spellcheck="false" :aria-invalid="patMissing || rejected" :aria-describedby="describedBy" @input="onInput" />
          <span v-if="patMissing" id="pat-error" class="t-caption" :class="$style['field-error']" role="alert">Pega un token para continuar.</span>
        </label>
        <p v-if="fineGrained" id="pat-scope" class="t-caption" :class="$style.caution">
          <AppIcon name="alert" :size="14" />
          <span>Un token detallado solo ve los repositorios de un propietario y necesita lectura en Actions, Commit statuses, Issues, Metadata y Pull requests. Para tu cuenta y tus organizaciones, usa un token clásico.</span>
        </p>
        <AppButton type="submit" variant="primary" size="lg" :aria-disabled="busy" :aria-busy="busy">
          {{ busy ? 'Verificando…' : 'Conectar' }}
        </AppButton>
      </form>
    </li>
  </ol>
</template>

<style module>
.steps {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  margin: 0;
  padding: 0;
  list-style: none;
}
.step {
  display: flex;
  gap: var(--space-3);
}
.num {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  margin-top: 7px;
  border-radius: var(--radius-full);
  background: var(--color-surface-sunken);
  box-shadow: var(--shadow-sunken);
  color: var(--color-text-muted);
}
.body {
  display: flex;
  flex: 1;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-2);
  min-width: 0;
}
.form {
  align-items: stretch;
}
.body > :global(.t-caption) {
  margin: 0;
}
.field {
  display: flex;
  flex-direction: column;
  align-self: stretch;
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
.caution {
  display: flex;
  align-items: flex-start;
  gap: var(--space-2);
  margin: 0;
  padding: var(--space-2) var(--space-3);
  border-radius: var(--radius-lg);
  background: var(--color-state-caution-container);
  color: var(--color-state-caution);
}
.caution > :first-child {
  flex-shrink: 0;
  margin-top: 2px;
}
</style>

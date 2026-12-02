<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, useTemplateRef, watch } from 'vue'
import { dialogIn, fadeOut, transitionHooks } from '@/animations'
import EveSetupSteps from '@/components/domain/EveSetupSteps.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import KbdKey from '@/components/ui/KbdKey.vue'
import { useEveConnect } from '@/composables/useEveConnect'
import { useEveOnboarding } from '@/composables/useEveOnboarding'
import { EVE_KEY_ENV, eveOnboardingDoneAfterTokenChange, shouldOfferEveOnboarding } from '@/domain/eveSetup'
import { isMac } from '@/platform/tauri'
import { useAgentStore } from '@/stores/agent'
import { useSettingsStore } from '@/stores/settings'

const settings = useSettingsStore()
const agent = useAgentStore()
const { open, show, hide } = useEveOnboarding()
const transition = transitionHooks(dialogIn, fadeOut)
const dialog = useTemplateRef<HTMLElement>('dialog')

const offered = computed(() => shouldOfferEveOnboarding({ done: settings.eveOnboardingDone, tokenLoaded: agent.tokenLoaded, hasToken: agent.hasToken }))

function finish(): void {
  settings.eveOnboardingDone = true
  hide()
}

const { urlInput, keyInput, connecting, failure, urlValid, connect } = useEveConnect(finish)

function onKey(e: KeyboardEvent): void {
  if (e.key === 'Escape') {
    e.preventDefault()
    finish()
  } else if (e.key === 'Tab' && dialog.value) {
    const focusables = [...dialog.value.querySelectorAll<HTMLElement>('button:not(:disabled), input, summary')]
    const first = focusables[0]
    const last = focusables[focusables.length - 1]

    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault()
      last?.focus()
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault()
      first?.focus()
    }
  }
}

watch(
  offered,
  (isOffered) => {
    if (isOffered) show()
  },
  { immediate: true },
)

watch(
  () => agent.hasToken,
  (hasToken) => {
    settings.eveOnboardingDone = eveOnboardingDoneAfterTokenChange({ done: settings.eveOnboardingDone, hasToken, dialogOpen: open.value })
  },
  { immediate: true },
)

watch(
  open,
  async (isOpen, wasOpen) => {
    if (!isOpen) {
      if (wasOpen) document.getElementById('contenido-principal')?.focus()

      return
    }

    urlInput.value = settings.eveUrl
    await nextTick()
    dialog.value?.focus()
  },
  { immediate: true },
)

onMounted(() => {
  void agent.initToken()
})

onBeforeUnmount(hide)
</script>

<template>
  <Teleport to="body">
    <Transition v-bind="transition">
      <div v-if="open" :class="$style.backdrop">
        <div ref="dialog" :class="$style.dialog" role="dialog" tabindex="-1" aria-modal="true" aria-labelledby="eve-onboarding-title" aria-describedby="eve-onboarding-lead" @keydown="onKey">
          <header :class="$style.header">
            <span :class="$style.mark" aria-hidden="true"><AppIcon name="sparkle-fill" :size="16" /></span>
            <h2 id="eve-onboarding-title" class="t-title">Conecta el agente Eve</h2>
            <span class="t-caption subtle">Opcional</span>
          </header>

          <div :class="$style.body">
            <p id="eve-onboarding-lead" class="t-body-sm muted" :class="$style.lead">
              Eve es un asistente que analiza tus pull requests y fallos de CI desde un panel lateral que abres con <KbdKey>{{ isMac ? '⌘ J' : 'Ctrl J' }}</KbdKey>.
              Se ejecuta en tu propio servidor de Vercel; Repo Radar solo le envía lo que preguntes y el elemento que elijas.
            </p>

            <section :class="$style.section" aria-labelledby="eve-onboarding-steps">
              <h3 id="eve-onboarding-steps" class="t-body-medium">Desde cero</h3>
              <EveSetupSteps />
            </section>

            <form id="eve-onboarding-form" :class="$style.section" aria-labelledby="eve-onboarding-connect" @submit.prevent="connect">
              <h3 id="eve-onboarding-connect" class="t-body-medium">Conectar</h3>
              <label :class="$style.field">
                <span class="t-caption muted">Dirección del servidor</span>
                <input v-model="urlInput" type="url" :class="$style.input" :aria-invalid="!urlValid" placeholder="https://repo-radar-agent.vercel.app" spellcheck="false" />
              </label>
              <label :class="$style.field">
                <span class="t-caption muted">Clave de acceso · el valor de <span class="t-mono">{{ EVE_KEY_ENV }}</span></span>
                <input v-model="keyInput" type="password" :class="$style.input" placeholder="Se guarda cifrada en el llavero del sistema" autocomplete="off" />
              </label>
              <p v-if="failure" class="t-body-sm" :class="$style.error" role="alert"><AppIcon name="alert" :size="14" /> {{ failure }}</p>
            </form>
          </div>

          <footer :class="$style.footer">
            <span class="t-caption subtle">Puedes hacerlo más tarde en Ajustes → Agente Eve.</span>
            <div :class="$style.actions">
              <AppButton variant="ghost" :disabled="connecting" @click="finish">Omitir</AppButton>
              <AppButton type="submit" form="eve-onboarding-form" variant="primary" icon="plug" :disabled="connecting || !urlValid">
                {{ connecting ? 'Conectando…' : 'Conectar' }}
              </AppButton>
            </div>
          </footer>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style module>
.backdrop {
  position: fixed;
  inset: 0;
  z-index: 100;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: var(--space-6);
  background: var(--backdrop);
  backdrop-filter: blur(4px);
}
.dialog {
  display: flex;
  flex-direction: column;
  width: 560px;
  max-width: 100%;
  max-height: 100%;
  border-radius: var(--radius-xl);
  background: var(--color-surface);
  box-shadow: var(--shadow-modal);
  outline: 0;
}
.header {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  padding: var(--space-4) var(--space-6);
  border-bottom: 1px solid var(--color-border);
}
.header h2 {
  flex: 1;
}
.mark {
  display: grid;
  place-items: center;
  width: 28px;
  height: 28px;
  border-radius: var(--radius-full);
  background: var(--color-signal);
  color: var(--color-on-signal);
}
.body {
  display: flex;
  flex-direction: column;
  gap: var(--space-6);
  padding: var(--space-5) var(--space-6) var(--space-6);
  overflow-y: auto;
}
.lead {
  max-width: 62ch;
}
.section {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}
.field {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
}
.input {
  height: 34px;
  padding: 0 var(--space-3);
  border: 0;
  border-radius: var(--radius-md);
  background: var(--color-surface-sunken);
  box-shadow: var(--shadow-sunken);
  color: var(--color-text);
  font-size: var(--type-body-size);
  user-select: text;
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
.footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-4);
  flex-wrap: wrap;
  padding: var(--space-3) var(--space-6);
  border-top: 1px solid var(--color-border);
}
.actions {
  display: flex;
  gap: var(--space-2);
}
</style>

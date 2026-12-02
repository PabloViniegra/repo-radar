<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue'
import AppButton from '@/components/ui/AppButton.vue'
import { EVE_AUTH_DOCS_URL, EVE_CHANNEL_SNIPPET, EVE_SETUP_STEPS } from '@/domain/eveSetup'
import { openExternal } from '@/platform/tauri'

const copiedId = ref<string | null>(null)
let resetTimer: ReturnType<typeof setTimeout> | undefined

async function copy(id: string, text: string): Promise<void> {
  await navigator.clipboard.writeText(text)
  copiedId.value = id
  clearTimeout(resetTimer)
  resetTimer = setTimeout(() => (copiedId.value = null), 1500)
}

onBeforeUnmount(() => clearTimeout(resetTimer))
</script>

<template>
  <ol :class="$style.steps">
    <li v-for="step in EVE_SETUP_STEPS" :key="step.id" :class="$style.step">
      <div :class="$style.text">
        <span class="t-body-medium">{{ step.title }}</span>
        <span class="t-body-sm muted">{{ step.detail }}</span>
      </div>
      <div :class="$style.command">
        <code class="t-mono selectable truncate">{{ step.command }}</code>
        <AppButton size="sm" variant="ghost" :icon="copiedId === step.id ? 'check' : 'copy'" :label="copiedId === step.id ? 'Copiado' : `Copiar: ${step.command}`" icon-only @click="copy(step.id, step.command)" />
      </div>
      <details v-if="step.id === 'key'" :class="$style.snippet">
        <summary class="t-body-sm">Ver agent/channels/eve.ts</summary>
        <div :class="$style['snippet-body']">
          <pre class="t-mono selectable"><code>{{ EVE_CHANNEL_SNIPPET }}</code></pre>
          <div :class="$style['snippet-actions']">
            <AppButton size="sm" variant="ghost" :icon="copiedId === 'snippet' ? 'check' : 'copy'" @click="copy('snippet', EVE_CHANNEL_SNIPPET)">
              {{ copiedId === 'snippet' ? 'Copiado' : 'Copiar código' }}
            </AppButton>
            <AppButton size="sm" variant="ghost" icon="link-external" @click="openExternal(EVE_AUTH_DOCS_URL)">Guía de autenticación</AppButton>
          </div>
        </div>
      </details>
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
  counter-reset: step;
}
.step {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  padding-left: var(--space-8);
  counter-increment: step;
}
.step::before {
  content: counter(step);
  position: absolute;
  top: 0;
  left: 0;
  display: grid;
  place-items: center;
  width: 22px;
  height: 22px;
  border-radius: var(--radius-full);
  background: var(--color-surface-sunken);
  box-shadow: var(--shadow-sunken);
  color: var(--color-text-muted);
  font-family: var(--font-mono);
  font-size: var(--type-mono-sm-size);
}
.text {
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.command {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  min-width: 0;
  padding: var(--space-1) var(--space-1) var(--space-1) var(--space-3);
  border-radius: var(--radius-md);
  background: var(--color-surface-sunken);
  box-shadow: var(--shadow-sunken);
}
.command code {
  flex: 1;
  min-width: 0;
  font-size: var(--type-mono-sm-size);
}
.snippet summary {
  width: fit-content;
  color: var(--color-text-muted);
  text-decoration: underline;
  text-underline-offset: 3px;
  cursor: pointer;
}
.snippet summary:hover {
  color: var(--color-text);
}
.snippet-body {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  margin-top: var(--space-2);
}
.snippet pre {
  margin: 0;
  font-size: var(--type-mono-sm-size);
  line-height: var(--type-mono-sm-line);
  padding: var(--space-3);
  overflow-x: auto;
  border-radius: var(--radius-md);
  background: var(--color-surface-sunken);
  box-shadow: var(--shadow-sunken);
}
.snippet-actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
}
</style>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useTemplateRef, watch } from 'vue'
import { useRouter } from 'vue-router'
import { nextPrompt } from 'eve/events'
import { useEveAgent } from 'eve/vue'
import AppButton from '@/components/ui/AppButton.vue'
import ErrorBanner from '@/components/ui/ErrorBanner.vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import StatusDot from '@/components/ui/StatusDot.vue'
import AgentActivityBar from './AgentActivityBar.vue'
import AgentComposer from './AgentComposer.vue'
import AgentMessageItem from './AgentMessageItem.vue'
import { buildClientContext, describeActivity, EVE_STARTER_PROMPTS, formatContextLabel, type InteractionAnswer } from '@/domain/eve'
import { useEveRecovery } from '@/composables/useEveRecovery'
import type { SyncError } from '@/domain/types'
import { buildEveHeaders } from '@/services/eve/client'
import { useAgentStore } from '@/stores/agent'
import { useDashboard } from '@/queries/useDashboard'

const props = defineProps<{ baseUrl: string; sessionKey: string }>()

const router = useRouter()
const agentStore = useAgentStore()
const dashboard = useDashboard()

const feedEl = useTemplateRef<HTMLElement>('feedEl')
const draft = ref('')
const focusTrigger = ref(0)
const pendingAnswer = ref<InteractionAnswer | null>(null)

const initialSession = agentStore.sessionFor(props.sessionKey)

const eve = useEveAgent({
  baseUrl: props.baseUrl,
  headers: buildEveHeaders(() => agentStore.readTokenFor(props.sessionKey)),
  initialSession,
  resume: Boolean(initialSession),
  onSessionChange: (session) => agentStore.persistSession(props.sessionKey, session),
})

const isBusy = computed(() => eve.status.value === 'busy' || eve.status.value === 'resuming')

// `busy` also covers a submitted answer or other running work; eve only forbids answering while resuming.
const isResuming = computed(() => eve.status.value === 'resuming')
const activePromptId = computed(() => nextPrompt(eve.view.value)?.interactionId ?? null)

const latestAssistantParts = computed(() => {
  const list = eve.messages.value

  for (let i = list.length - 1; i >= 0; i -= 1) {
    if (list[i].role === 'assistant') return list[i].parts
  }

  return []
})

const activity = computed(() => describeActivity(eve.status.value, latestAssistantParts.value))
const statusDot = computed(() => (eve.error.value ? 'alert' : activity.value.active ? 'caution' : 'ok'))
const contextLabel = computed(() => (agentStore.context ? formatContextLabel(agentStore.context) : null))

const bannerError = computed<SyncError | null>(() =>
  eve.error.value ? { kind: 'other', message: eve.error.value.message } : null,
)

function scrollToBottom(): void {
  nextTick(() => {
    if (feedEl.value) feedEl.value.scrollTop = feedEl.value.scrollHeight
  })
}

async function submit(textOverride?: string): Promise<void> {
  const text = (textOverride ?? draft.value).trim()

  if (!text || isBusy.value) return
  const prevContext = agentStore.context
  draft.value = ''

  const clientContext = buildClientContext(prevContext, dashboard.viewer?.login)
  agentStore.clearContext()

  try {
    await eve.send(text, clientContext ? { clientContext } : undefined)
  } catch {
    if (!textOverride) draft.value = text
    agentStore.context = prevContext
  }
}

async function handleAnswer(payload: InteractionAnswer): Promise<void> {
  pendingAnswer.value = payload

  try {
    await eve.respond([{ interactionId: payload.interactionId, optionId: payload.optionId }])
  } catch {
    /* Transport errors surface through eve.error. */
    if (pendingAnswer.value === payload) pendingAnswer.value = null
  }
}

async function handleCancel(): Promise<void> {
  try {
    await eve.cancel()
  } catch {
    /* Cancelling before a session is active is safe to ignore. */
  }
}

function resetSession(): void {
  eve.newSession()
  agentStore.persistSession(props.sessionKey, undefined)
}

const { canResume, canReset, recover } = useEveRecovery(eve, resetSession)

function openSettings(): void {
  agentStore.hide()
  router.push('/settings')
}

watch(
  () => agentStore.pendingDraft,
  (next) => {
    if (!next) return
    draft.value = agentStore.consumeDraft()
    focusTrigger.value += 1
  },
  { immediate: true },
)

watch(
  () => isBusy.value,
  (next) => agentStore.setBusy(next),
  { immediate: true },
)

// eve rebuilds the messages array on every streamed update, so a shallow watch is enough.
watch([() => eve.messages.value, () => activity.value.label], () => scrollToBottom())

onMounted(() => scrollToBottom())

onBeforeUnmount(() => agentStore.setBusy(false))
</script>

<template>
  <div :class="$style.session">
    <header :class="$style.header">
      <div :class="$style.title">
        <StatusDot :state="statusDot" :pulse="activity.active" />
        <span class="t-title">Agente Eve</span>
        <span class="t-caption subtle truncate">{{ activity.label }}</span>
      </div>
      <div :class="$style.actions">
        <AppButton v-if="isBusy" size="sm" variant="ghost" icon="stop" label="Cancelar turno" icon-only @click="handleCancel()" />
        <AppButton size="sm" variant="ghost" icon="plus" label="Nueva sesión" icon-only :disabled="!canReset" @click="resetSession" />
        <AppButton size="sm" variant="ghost" icon="gear" label="Configurar Eve" icon-only @click="openSettings" />
        <AppButton size="sm" variant="ghost" icon="x" label="Cerrar panel" icon-only @click="agentStore.hide()" />
      </div>
    </header>

    <div v-if="bannerError" :class="$style.banner">
      <ErrorBanner :error="bannerError" :action-label="canResume ? 'Reconectar' : 'Descartar'" @retry="recover" />
    </div>

    <div ref="feedEl" :class="$style.feed" role="log" tabindex="0" aria-label="Conversación">
      <div v-if="!eve.messages.value.length" :class="$style.empty">
        <AppIcon name="sparkle-fill" :size="20" class="subtle" />
        <p class="t-title">Eve</p>
        <p class="t-body-sm muted">Pregunta sobre tus repositorios, PRs o fallos de CI, o lanza una consulta desde cualquier fila.</p>
        <div :class="$style.starters">
          <button v-for="prompt in EVE_STARTER_PROMPTS" :key="prompt" type="button" class="t-body-sm" :class="$style.starter" :disabled="isBusy" @click="submit(prompt)">
            {{ prompt }}
          </button>
        </div>
      </div>

      <AgentMessageItem v-for="msg in eve.messages.value" :key="msg.id" :message="msg" :disabled="isResuming" :pending-answer="pendingAnswer" :active-prompt-id="activePromptId" @answer="handleAnswer" />

      <AgentActivityBar :activity="activity" />
    </div>

    <AgentComposer v-model="draft" :context-label="contextLabel" :disabled="isBusy" :focus-trigger="focusTrigger" @submit="submit()" @cancel="handleCancel()" @clear-context="agentStore.clearContext()" />
  </div>
</template>

<style module>
.session,
.feed,
.empty,
.starters {
  display: flex;
  flex-direction: column;
}
.session {
  height: 100%;
  min-height: 0;
}
.header,
.title,
.actions {
  display: flex;
  align-items: center;
}
.header {
  justify-content: space-between;
  gap: var(--space-2);
  padding: var(--space-3);
  border-bottom: 1px solid var(--color-border);
}
.title {
  gap: var(--space-2);
  min-width: 0;
}
.actions {
  gap: var(--space-1);
}
.banner {
  padding: var(--space-3) var(--space-3) 0;
}
.feed {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  gap: var(--space-3);
  padding: var(--space-3);
}
.empty {
  align-items: flex-start;
  gap: var(--space-2);
  padding: var(--space-4) var(--space-2);
}
.starters {
  gap: var(--space-2);
  width: 100%;
  margin-top: var(--space-2);
}
.starter {
  text-align: left;
  padding: var(--space-2) var(--space-3);
  border: 0;
  border-radius: var(--radius-lg);
  background: var(--color-surface-raised);
  box-shadow: var(--shadow-raised);
  color: var(--color-text-muted);
  transition: color var(--motion-fast) var(--motion-ease-out);
}
.starter:hover:not(:disabled) {
  color: var(--color-text);
}
</style>

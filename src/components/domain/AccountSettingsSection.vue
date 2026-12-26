<script setup lang="ts">
import { nextTick, ref, useTemplateRef } from 'vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import UserAvatar from '@/components/ui/UserAvatar.vue'
import { useSignOut } from '@/composables/useSignOut'
import { clockTime } from '@/domain/time'
import { useDashboard } from '@/queries/useDashboard'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
const dashboard = useDashboard()

const endSession = useSignOut()

const confirmingSignOut = ref(false)
const signingOut = ref(false)

const cancelSignOutWrap = useTemplateRef<HTMLElement>('cancelSignOutWrap')
const triggerSignOutWrap = useTemplateRef<HTMLElement>('triggerSignOutWrap')

async function openSignOutConfirm(): Promise<void> {
  confirmingSignOut.value = true
  await nextTick()
  cancelSignOutWrap.value?.querySelector('button')?.focus()
}

async function cancelSignOutConfirm(): Promise<void> {
  confirmingSignOut.value = false
  await nextTick()
  triggerSignOutWrap.value?.querySelector('button')?.focus()
}

async function signOut(): Promise<void> {
  if (signingOut.value) return

  signingOut.value = true

  try {
    await endSession()
  } finally {
    signingOut.value = false
  }
}
</script>

<template>
  <section class="section">
    <div class="section-header"><h2 class="t-headline-md">Cuenta</h2></div>
    <div class="panel">
      <div class="list">
        <div :class="$style.row">
          <div v-if="dashboard.viewer" :class="$style.account">
            <UserAvatar :src="dashboard.viewer.avatarUrl" :login="dashboard.viewer.login" :size="32" />
            <div>
              <p class="t-title">{{ dashboard.viewer.name ?? dashboard.viewer.login }}</p>
              <p class="t-body-sm muted">@{{ dashboard.viewer.login }}</p>
            </div>
          </div>
          <div v-else :class="$style.account">
            <AppIcon name="mark-github" :size="20" class="subtle" />
            <div>
              <p class="t-title">Sesión activa en GitHub</p>
              <p class="t-body-sm muted">Cargando datos de perfil…</p>
            </div>
          </div>

          <div v-if="confirmingSignOut" :class="$style.confirm" @keydown.esc.stop="cancelSignOutConfirm">
            <span class="t-body-sm muted">Elimina tu token del llavero del sistema.</span>
            <span ref="cancelSignOutWrap">
              <AppButton variant="ghost" :disabled="signingOut" @click="cancelSignOutConfirm">Cancelar</AppButton>
            </span>
            <AppButton variant="danger" icon="sign-out" :disabled="signingOut" @click="signOut">
              {{ signingOut ? 'Cerrando…' : 'Cerrar sesión' }}
            </AppButton>
          </div>
          <span v-else ref="triggerSignOutWrap">
            <AppButton variant="secondary" icon="sign-out" @click="openSignOutConfirm">Cerrar sesión…</AppButton>
          </span>
        </div>

        <p v-if="auth.error" class="t-body-sm" :class="$style.error" role="alert">
          {{ auth.error.message }}
          <span v-if="auth.error.detail" class="t-mono selectable">{{ auth.error.detail }}</span>
        </p>

        <div :class="$style.row">
          <span class="t-body-sm muted">Cuota de la API</span>
          <span v-if="dashboard.rateLimit" class="t-mono subtle">
            {{ dashboard.rateLimit.remaining }} / {{ dashboard.rateLimit.limit }} · reinicio {{ clockTime(dashboard.rateLimit.resetAt) }}
          </span>
          <span v-else class="t-mono subtle">—</span>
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
  flex-wrap: wrap;
  padding: var(--space-3);
  min-height: 44px;
}
.account {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  min-width: 0;
}
.confirm {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  flex-wrap: wrap;
}
.error {
  padding: 0 var(--space-3) var(--space-3);
  color: var(--color-state-alert);
}
</style>

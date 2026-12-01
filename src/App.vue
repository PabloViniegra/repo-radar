<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { RouterView } from 'vue-router'
import TitleBar from '@/components/domain/TitleBar.vue'
import SideNav from '@/components/domain/SideNav.vue'
import AgentDrawer from '@/components/domain/AgentDrawer.vue'
import CommandPalette from '@/components/domain/CommandPalette.vue'
import ShortcutHelp from '@/components/domain/ShortcutHelp.vue'
import SessionScope from '@/components/domain/SessionScope.vue'
import OctIcon from '@/components/ui/OctIcon.vue'
import AuthView from '@/views/AuthView.vue'
import { useAuthStore } from '@/stores/auth'
import { provideDashboard } from '@/queries/useDashboard'
import { clockTime } from '@/domain/time'

const auth = useAuthStore()
const dashboard = provideDashboard()

onMounted(() => auth.init())

const offline = computed(() => dashboard.error?.kind === 'offline')
</script>

<template>
  <div :class="$style.app">
    <TitleBar />

    <div v-if="auth.status === 'loading'" :class="$style.boot" />

    <AuthView v-else-if="auth.status === 'signed-out'" :class="$style.body" />

    <SessionScope v-else>
      <div v-if="offline" class="t-body-sm" :class="$style.offline" role="status">
        <OctIcon name="cloud-offline" :size="14" />
        Sin conexión. Mostrando datos de {{ dashboard.lastSyncedAt ? clockTime(dashboard.lastSyncedAt) : 'la última sesión' }}
      </div>
      <div :class="[$style.body, $style.shell]">
        <SideNav />
        <main :class="$style.content">
          <RouterView v-slot="{ Component }">
            <component :is="Component" />
          </RouterView>
        </main>
        <AgentDrawer />
      </div>
      <CommandPalette />
      <ShortcutHelp />
    </SessionScope>
  </div>
</template>

<style module>
.app {
  display: flex;
  flex-direction: column;
  height: 100vh;
}
.body {
  flex: 1;
  min-height: 0;
}
.boot {
  flex: 1;
}
.shell {
  display: flex;
}
.content {
  flex: 1;
  min-width: 0;
  overflow-y: auto;
  container: content / inline-size;
}
.offline {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-2);
  height: 32px;
  flex-shrink: 0;
  background: var(--color-state-pending-container);
  color: var(--color-state-pending);
  border-bottom: 1px solid var(--color-border);
}
</style>

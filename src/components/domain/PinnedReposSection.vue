<script setup lang="ts">
import { nextTick, ref, useTemplateRef } from 'vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import RepoName from '@/components/domain/RepoName.vue'
import { useSettingsStore } from '@/stores/settings'

const settings = useSettingsStore()

const lastUnpinned = ref<string | null>(null)
const listEl = useTemplateRef<HTMLElement>('listEl')
const undoWrap = useTemplateRef<HTMLElement>('undoWrap')

async function unpin(name: string, index: number): Promise<void> {
  settings.togglePin(name)
  lastUnpinned.value = name
  await nextTick()

  const buttons = listEl.value?.querySelectorAll<HTMLButtonElement>('[data-unpin] button')
  const nextBtn = buttons?.[Math.min(index, (buttons?.length ?? 1) - 1)]

  if (nextBtn) {
    nextBtn.focus()
  } else {
    undoWrap.value?.querySelector('button')?.focus()
  }
}

async function undoUnpin(): Promise<void> {
  const name = lastUnpinned.value

  if (!name) return

  if (!settings.isPinned(name)) settings.togglePin(name)

  lastUnpinned.value = null
  await nextTick()

  const buttons = listEl.value?.querySelectorAll<HTMLButtonElement>('[data-unpin] button')
  buttons?.[buttons.length - 1]?.focus()
}
</script>

<template>
  <section class="section">
    <div class="section-header">
      <h2 class="t-headline-md">Repositorios fijados</h2>
      <span v-if="settings.pinned.length" class="t-mono subtle">{{ settings.pinned.length }}</span>
    </div>

    <div class="panel">
      <div ref="listEl" class="list">
        <div v-if="lastUnpinned" :class="$style.undo" role="status">
          <span class="t-body-sm muted truncate">Quitado {{ lastUnpinned }}</span>
          <span ref="undoWrap">
            <AppButton size="sm" variant="ghost" @click="undoUnpin">Deshacer</AppButton>
          </span>
        </div>

        <div v-if="!settings.pinned.length" :class="$style.empty">
          <AppIcon name="pin" :size="16" class="subtle" />
          <p class="t-body-sm muted">Fija repositorios desde Resumen para mantenerlos en el filtro Fijados.</p>
        </div>

        <div v-for="(name, index) in settings.pinned" :key="name" :class="$style.row">
          <RepoName :full="name" />
          <span data-unpin>
            <AppButton
              size="sm"
              variant="ghost"
              icon="x"
              :label="`Desfijar ${name}`"
              icon-only
              @click="unpin(name, index)"
            />
          </span>
        </div>
      </div>
    </div>
  </section>
</template>

<style module>
.row,
.undo {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  padding: var(--space-2) var(--space-3);
  min-height: 40px;
}
.empty {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  padding: var(--space-3);
}
</style>

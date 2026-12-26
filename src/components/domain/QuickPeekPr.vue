<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import ErrorBanner from '@/components/ui/ErrorBanner.vue'
import SkeletonRows from '@/components/ui/SkeletonRows.vue'
import StatusBadge from '@/components/ui/StatusBadge.vue'
import { describeSyncError } from '@/domain/errors'
import {
  checkState, eveQuickPrompts, mergeableMeta, prCheckoutCommand, sortChecks, summarizeChecks, truncateText,
} from '@/domain/peek'
import { prMeta } from '@/domain/state'
import { relativeTime } from '@/domain/time'
import type { PullRequest, SyncError } from '@/domain/types'
import { openExternal } from '@/platform/tauri'
import { usePullRequestDetailQuery } from '@/queries/github'
import { toSyncError } from '@/services/github/client'
import { useAgentStore } from '@/stores/agent'
import { usePeekStore } from '@/stores/peek'
import { vTooltip } from '@/directives/tooltip'
import CopyButton from './CopyButton.vue'

const props = defineProps<{ pr: PullRequest }>()
const agent = useAgentStore()
const peek = usePeekStore()

const prRef = computed(() => props.pr)
const query = usePullRequestDetailQuery(prRef)
const copied = ref(false)
let copyTimer: ReturnType<typeof setTimeout> | null = null

const state = computed(() => prMeta(props.pr))
const detail = computed(() => query.data.value ?? null)
const mergeable = computed(() => (detail.value ? mergeableMeta(detail.value.mergeable) : null))
const checks = computed(() => sortChecks(detail.value?.checks ?? []))
const checkCounts = computed(() => summarizeChecks(checks.value))
const files = computed(() => detail.value?.files.slice(0, 8) ?? [])
const comments = computed(() => detail.value?.comments ?? [])
const prompts = computed(() => (agent.configured ? eveQuickPrompts({ kind: 'pr', pr: props.pr }) : []))

const error = computed<SyncError | null>(() => (query.error.value ? describeSyncError(toSyncError(query.error.value), 'detail') : null))

async function copyCheckout(): Promise<void> {
  try {
    await navigator.clipboard.writeText(prCheckoutCommand(props.pr))
    copied.value = true

    if (copyTimer) clearTimeout(copyTimer)
    copyTimer = setTimeout(() => {
      copied.value = false
    }, 1800)
  } catch {
    /* Clipboard may be unavailable in restricted contexts. */
  }
}

function askEve(prompt: string): void {
  const currentDetail = detail.value ?? undefined
  peek.close()
  agent.askAbout({ kind: 'pr', pr: props.pr, detail: currentDetail }, prompt)
}

onBeforeUnmount(() => {
  if (copyTimer) clearTimeout(copyTimer)
})
</script>

<template>
  <div :class="$style.stack">
    <div :class="$style.meta">
      <StatusBadge :meta="state" />
      <span v-if="mergeable" class="t-body-sm" :class="[$style.pill, $style[`c-${mergeable.state}`]]">
        <AppIcon :name="mergeable.icon" :size="13" />
        {{ mergeable.label }}
      </span>
      <span class="t-body-sm subtle">{{ relativeTime(pr.updatedAt) }}</span>
    </div>

    <div v-if="detail" :class="$style.stats">
      <CopyButton class="t-mono" :class="$style.branch" :text="detail.headRefName" label="Copiar nombre de la rama"><span class="truncate">{{ detail.headRefName }} → {{ detail.baseRefName }}</span></CopyButton>
      <span class="t-mono" :class="$style.add">+{{ detail.additions }}</span>
      <span class="t-mono" :class="$style.del">-{{ detail.deletions }}</span>
      <span class="t-body-sm subtle">{{ detail.changedFiles }} {{ detail.changedFiles === 1 ? 'archivo' : 'archivos' }}</span>
    </div>

    <div :class="$style.actions">
      <AppButton size="sm" variant="secondary" icon="link-external" @click="openExternal(pr.url)">GitHub</AppButton>
      <AppButton size="sm" variant="secondary" :icon="copied ? 'check' : 'copy'" @click="copyCheckout">
        {{ copied ? 'Copiado' : 'Checkout' }}
      </AppButton>
      <AppButton
        v-for="item in prompts"
        :key="item.label"
        size="sm"
        variant="ghost"
        icon="sparkle-fill"
        @click="askEve(item.prompt)"
      >
        {{ item.label }}
      </AppButton>
    </div>

    <ErrorBanner v-if="error" :error="error" @retry="query.refetch()" />
    <SkeletonRows v-else-if="query.isPending.value" :rows="4" />

    <template v-else-if="detail">
      <section v-if="checks.length" :class="$style.section">
        <h3 class="t-label muted">
          Checks ({{ checkCounts.failed }} fallos · {{ checkCounts.pending }} en curso · {{ checkCounts.passed }} ok)
        </h3>
        <p v-if="detail.totalChecks > checks.length" class="t-caption muted">Se muestran {{ checks.length }} de {{ detail.totalChecks }}. Puede haber fallos en el resto; ábrelo en GitHub para verlos todos.</p>
        <div :class="$style.list">
          <div v-for="check in checks" :key="check.id" :class="$style.item">
            <AppIcon :name="checkState(check).icon" :size="14" :class="$style[`c-${checkState(check).state}`]" />
            <a v-if="check.url" :href="check.url" class="truncate t-body-sm" :class="$style['item-link']" @click.prevent="openExternal(check.url)">
              {{ check.name }}
            </a>
            <span v-else class="truncate t-body-sm" :class="$style['item-name']">{{ check.name }}</span>
          </div>
        </div>
      </section>

      <section v-if="files.length" :class="$style.section">
        <h3 class="t-label muted">Archivos ({{ detail.changedFiles }})</h3>
        <div :class="$style.list">
          <div v-for="file in files" :key="file.path" :class="$style.item">
            <span class="t-mono truncate" :class="$style['file-path']" v-tooltip="file.path">{{ file.path }}</span>
            <span class="t-mono" :class="$style.add">+{{ file.additions }}</span>
            <span class="t-mono" :class="$style.del">-{{ file.deletions }}</span>
          </div>
        </div>
      </section>

      <section v-if="comments.length" :class="$style.section">
        <h3 class="t-label muted">Últimos comentarios</h3>
        <div :class="$style.list">
          <article v-for="comment in comments" :key="comment.id" :class="$style.comment">
            <div :class="$style['comment-head']">
              <span class="t-body-medium">@{{ comment.author }}</span>
              <span class="t-body-sm subtle">{{ relativeTime(comment.createdAt) }}</span>
            </div>
            <p class="t-body-sm muted selectable" :class="$style['comment-body']">{{ truncateText(comment.body, 220) }}</p>
          </article>
        </div>
      </section>
    </template>
  </div>
</template>

<style module>
.stack {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}
.meta,
.stats,
.actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
}
.pill {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}
.branch {
  max-width: 100%;
  padding: 2px 6px;
  border-radius: var(--radius-sm);
  background: var(--color-background);
  font-size: var(--type-caption-size);
}
.add {
  color: var(--color-state-ok);
  font-size: var(--type-caption-size);
}
.del {
  color: var(--color-state-alert);
  font-size: var(--type-caption-size);
}
.section {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}
.list {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
}
.item {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  padding: var(--space-1) var(--space-2);
  border-radius: var(--radius-sm);
  background: var(--color-background);
  min-width: 0;
}
.item-link,
.item-name,
.file-path {
  flex: 1;
  min-width: 0;
  color: inherit;
  text-decoration: none;
}
.item-link:hover {
  text-decoration: underline;
}
.file-path {
  font-size: var(--type-caption-size);
}
.comment {
  padding: var(--space-2) var(--space-3);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-background);
}
.comment-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
}
.comment-body {
  margin: var(--space-1) 0 0;
  white-space: pre-wrap;
  word-break: break-word;
}
.c-alert { color: var(--color-state-alert); }
.c-caution { color: var(--color-state-caution); }
.c-ok { color: var(--color-state-ok); }
.c-idle { color: var(--color-state-idle); }
</style>

<script setup lang="ts">
import { computed, useTemplateRef, watchEffect } from 'vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import ErrorBanner from '@/components/ui/ErrorBanner.vue'
import SkeletonRows from '@/components/ui/SkeletonRows.vue'
import StatusBadge from '@/components/ui/StatusBadge.vue'
import RerunButton from './RerunButton.vue'
import { useInspectedRun } from '@/composables/useInspectedRun'
import { describeSyncError } from '@/domain/errors'
import { eveQuickPrompts, failureLocation, isStepFailing, jobState, sortJobs } from '@/domain/peek'
import { rerunMode } from '@/domain/runs'
import { runMeta } from '@/domain/state'
import { duration, relativeTime } from '@/domain/time'
import type { SyncError, WorkflowRun } from '@/domain/types'
import { openExternal } from '@/platform/tauri'
import { useRetryRecovery, useWorkflowRerunStatus, useWorkflowRunDetailQuery } from '@/queries/github'
import { toSyncError } from '@/services/github/client'
import { useAgentStore } from '@/stores/agent'
import { usePeekStore } from '@/stores/peek'
import CopyButton from './CopyButton.vue'

const props = defineProps<{ run: WorkflowRun; focusFailure?: boolean }>()
const agent = useAgentStore()
const peek = usePeekStore()

const { current, confirmed } = useInspectedRun(() => props.run)
const runRef = computed(() => props.focusFailure ? props.run : current.value)
const query = useWorkflowRunDetailQuery(runRef)
const recovered = useRetryRecovery(runRef)
const stack = useTemplateRef<HTMLElement>('stack')
const origin = document.activeElement
let jumped = false

const meta = computed(() => runMeta(runRef.value))
const historical = computed(() => runRef.value.attempt < current.value.attempt)
const rerun = computed(() => confirmed.value && !historical.value ? rerunMode(current.value) : null)
const requested = useWorkflowRerunStatus(() => current.value)
const jobs = computed(() => sortJobs(query.data.value?.jobs ?? []))
const totalJobs = computed(() => query.data.value?.totalJobs ?? 0)
const failure = computed(() => props.focusFailure ? failureLocation(jobs.value) : null)
const annotations = computed(() => query.data.value?.annotations ?? [])
const prompts = computed(() => (agent.configured ? eveQuickPrompts({ kind: 'run', run: runRef.value }) : []))

const error = computed<SyncError | null>(() => (query.error.value ? describeSyncError(toSyncError(query.error.value), 'detail') : null))

function askEve(prompt: string): void {
  const detail = query.data.value
  peek.close()
  agent.askAbout({ kind: 'run', run: runRef.value, detail }, prompt)
}

watchEffect(() => {
  if (!props.focusFailure || query.isPending.value || error.value || jumped) return

  const target = stack.value?.querySelector<HTMLElement>('[data-failure-target]')

  if (!target) return

  jumped = true

  if (document.activeElement === origin) target.focus()
}, { flush: 'post' })
</script>

<template>
  <div ref="stack" :class="$style.stack">
    <div :class="$style.meta">
      <StatusBadge :meta="meta" />
      <span v-if="recovered" class="t-body-sm" :class="$style['c-caution']">Pasó al reintentar</span>
      <span class="t-mono" :class="$style.chip">{{ runRef.branch }}</span>
      <CopyButton class="t-mono subtle" :class="$style.sha" :text="runRef.sha" label="Copiar SHA completo">{{ runRef.sha.slice(0, 7) }}</CopyButton>
      <span class="t-body-sm subtle">{{ relativeTime(runRef.updatedAt) }}</span>
    </div>

    <p v-if="run.title && run.title !== run.name" class="t-body-sm muted">{{ run.title }}</p>

    <div :class="$style.actions">
      <AppButton data-focus-handoff size="sm" variant="secondary" icon="link-external" @click="openExternal(run.url)">GitHub</AppButton>
      <RerunButton v-if="rerun" :key="current.attempt" :run="current" :mode="rerun" labelled />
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
    <p v-if="!confirmed || historical || requested === 'success'" class="t-body-sm muted" role="status">
      <template v-if="!confirmed">Último estado conocido: intento {{ current.attempt }}, {{ runMeta(current).label }}.</template>
      <template v-else-if="historical">Viendo el intento {{ runRef.attempt }}. Intento actual {{ current.attempt }}: {{ runMeta(current).label }}.</template>
      <template v-else>Relanzamiento solicitado a GitHub.</template>
    </p>

    <ErrorBanner v-if="error" :error="error" @retry="query.refetch()" />
    <SkeletonRows v-else-if="query.isPending.value" :rows="4" />

    <template v-else>
      <section :class="$style.section">
        <h3
          class="t-label muted"
          :tabindex="focusFailure && !failure ? -1 : undefined"
          :data-failure-target="focusFailure && !failure || undefined"
        >Jobs ({{ totalJobs > jobs.length ? `${jobs.length} de ${totalJobs}` : jobs.length }})</h3>
        <p v-if="totalJobs > jobs.length" class="t-caption muted">Puede haber fallos en los jobs que no se muestran. Ábrelo en GitHub para verlos todos.</p>
        <div v-if="!jobs.length" class="t-body-sm subtle">Sin jobs registrados para esta ejecución.</div>
        <div v-else :class="$style.list">
          <div v-for="job in jobs" :key="job.id" :class="$style.card">
            <a
              :href="job.url"
              :class="$style['job-head']"
              :data-failure-target="failure?.jobId === job.id && failure.stepNumber === null || undefined"
              @click.prevent="openExternal(job.url)"
            >
              <AppIcon :name="jobState(job).icon" :size="14" :class="$style[`c-${jobState(job).state}`]" />
              <span class="truncate t-body-medium" :class="$style['job-name']">{{ job.name }}</span>
              <span v-if="job.startedAt" class="t-mono subtle" :class="$style.dur">
                {{ duration(job.startedAt, job.completedAt) }}
              </span>
            </a>
            <ul v-if="job.steps.some(isStepFailing)" :class="$style.steps">
              <li
                v-for="step in job.steps.filter(isStepFailing)"
                :key="step.number"
                class="t-body-sm"
                :class="$style['step-fail']"
                :tabindex="failure?.jobId === job.id && failure.stepNumber === step.number ? -1 : undefined"
                :data-failure-target="failure?.jobId === job.id && failure.stepNumber === step.number || undefined"
              >
                <AppIcon name="x-circle" :size="12" :class="$style['c-alert']" />
                <span>{{ step.number }}. {{ step.name }}</span>
              </li>
            </ul>
          </div>
        </div>
      </section>

      <section v-if="annotations.length" :class="$style.section">
        <h3 class="t-label muted">Anotaciones ({{ annotations.length }})</h3>
        <div :class="$style.list">
          <div v-for="item in annotations" :key="`${item.jobName}-${item.path}-${item.startLine}-${item.message.slice(0, 32)}`" :class="$style.annotation">
            <div class="t-mono subtle" :class="$style['ann-path']">
              {{ item.path ? `${item.path}:${item.startLine}` : item.jobName }}
            </div>
            <pre class="t-mono selectable" :class="$style['ann-msg']">{{ item.message }}</pre>
          </div>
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
.actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
}
.chip {
  padding: 2px 6px;
  border-radius: var(--radius-sm);
  background: var(--color-background);
  font-size: var(--type-caption-size);
}
.sha,
.dur,
.ann-path {
  font-size: var(--type-caption-size);
}
.section,
.list {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}
.card,
.annotation {
  padding: var(--space-2) var(--space-3);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-background);
}
.job-head {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  color: inherit;
  text-decoration: none;
}
.job-head:hover .job-name {
  text-decoration: underline;
}
.job-name {
  flex: 1;
  min-width: 0;
}
.steps {
  margin: var(--space-2) 0 0;
  padding: var(--space-2) 0 0;
  border-top: 1px solid var(--color-border);
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
}
.step-fail {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  color: var(--color-state-alert);
}
.ann-msg {
  margin: var(--space-1) 0 0;
  white-space: pre-wrap;
  word-break: break-word;
  font-size: var(--type-caption-size);
  color: var(--color-text);
}
.c-alert {
  color: var(--color-state-alert);
}
.c-caution {
  color: var(--color-state-caution);
}
.c-ok {
  color: var(--color-state-ok);
}
.c-idle {
  color: var(--color-state-idle);
}
</style>

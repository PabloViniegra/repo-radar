<script setup lang="ts">
import { computed } from 'vue'
import InsightRow from './InsightRow.vue'
import { insightMeta, streakText, trendText, type WorkflowInsight } from '@/domain/ciInsights'
import { formatSeconds } from '@/domain/time'
import { useNow } from '@/composables/useNow'
import { vTooltip } from '@/directives/tooltip'

const props = defineProps<{ insight: WorkflowInsight }>()
const now = useNow()

const meta = computed(() => insightMeta(props.insight))
const trend = computed(() => trendText(props.insight.duration?.changePct ?? null))

const detail = computed(() => {
  if (props.insight.streak) return streakText(props.insight.streak, now.value)

  if (props.insight.flaky) return 'Pasa al reintentar o alterna resultado en el mismo commit'

  return 'Sin fallos pendientes en la rama principal'
})
</script>

<template>
  <InsightRow :href="insight.url" :meta="meta" :title="insight.name" :repo="insight.repo">
    <span class="subtle truncate">{{ detail }}</span>
    <template #aside>
      <span
        v-if="trend"
        class="t-mono"
        :class="(insight.duration?.changePct ?? 0) > 0 ? $style.slower : $style.faster"
        v-tooltip="`Duración mediana ${trend} frente a las ejecuciones correctas anteriores`"
      >{{ trend }}</span>
      <span
        v-if="insight.duration"
        class="t-mono muted"
        :class="$style.dur"
        v-tooltip="'Duración mediana de las ejecuciones correctas cargadas'"
      >{{ formatSeconds(insight.duration.medianSeconds) }}</span>
    </template>
  </InsightRow>
</template>

<style module>
.dur {
  width: 64px;
  text-align: right;
  font-size: var(--type-caption-size);
}
.slower,
.faster {
  font-size: var(--type-caption-size);
}
.slower {
  color: var(--color-state-caution);
}
.faster {
  color: var(--color-state-ok);
}
</style>

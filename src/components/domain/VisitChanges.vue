<script setup lang="ts">
import { computed, ref } from 'vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import CounterPill from '@/components/ui/CounterPill.vue'
import { useNow } from '@/composables/useNow'
import { summarizeVisitEvents, type VisitEvent } from '@/domain/changes'
import { absoluteTime, relativeTime } from '@/domain/time'
import { openExternal } from '@/platform/tauri'
import { vTooltip } from '@/directives/tooltip'

const props = defineProps<{ events: VisitEvent[] }>()
const emit = defineEmits<{ seen: [] }>()
const now = useNow()
const expanded = ref(false)
const summary = computed(() => summarizeVisitEvents(props.events))

const labels = {
  'ci-failed': { title: 'CI empezó a fallar', icon: 'x-circle-fill' },
  'ci-recovered': { title: 'CI volvió a pasar', icon: 'check-circle' },
  review: { title: 'Nueva revisión pendiente', icon: 'eye' },
} as const

function eventUrl(event: VisitEvent): string {
  const repo = event.repo.split('/').map(encodeURIComponent).join('/')

  return `https://github.com/${repo}/${event.kind === 'review' ? `pull/${event.number}` : 'actions'}`
}
</script>

<template>
  <section class="section" aria-labelledby="visit-changes">
    <div class="section-header" :class="$style.header">
      <h2 id="visit-changes" class="t-headline-md" :class="$style.heading">
        Cambios desde la última visita
        <CounterPill :value="events.length" />
      </h2>
      <span class="t-body-sm muted" :class="$style.recap">{{ summary }}</span>
      <AppButton size="sm" variant="ghost" :aria-expanded="expanded" aria-controls="visit-changes-list" @click="expanded = !expanded">{{ expanded ? 'Ocultar' : 'Ver cambios' }}</AppButton>
      <AppButton size="sm" variant="ghost" @click="emit('seen')">Marcar como vistos</AppButton>
    </div>
    <div v-show="expanded" id="visit-changes-list" class="panel list">
      <a
        v-for="event in events"
        :key="event.id"
        class="row"
        :class="$style.event"
        :href="eventUrl(event)"
        data-row
        @click.prevent="openExternal(eventUrl(event))"
      >
        <AppIcon :name="labels[event.kind].icon" :class="$style[event.kind]" />
        <span :class="$style.summary">
          <strong class="t-body-medium">{{ labels[event.kind].title }}</strong>
          <span class="t-body-sm muted">
            {{ event.repo }} · {{ event.kind === 'review' ? `#${event.number} ${event.title}` : event.branch }}
          </span>
        </span>
        <time :datetime="event.at" v-tooltip="absoluteTime(event.at)" class="t-body-sm subtle" :class="$style.time">
          {{ relativeTime(event.at, now) }}
        </time>
      </a>
    </div>
  </section>
</template>

<style module>
.header {
  flex-wrap: wrap;
}
.heading {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
}
.recap {
  flex: 1;
}
.event {
  padding-block: var(--space-2);
  color: inherit;
  text-decoration: none;
}
.summary {
  display: grid;
  flex: 1;
  min-width: 0;
  overflow-wrap: anywhere;
}
.time {
  flex-shrink: 0;
}
.ci-failed {
  color: var(--color-state-alert);
}
.ci-recovered {
  color: var(--color-state-ok);
}
.review {
  color: var(--color-state-caution);
}
</style>

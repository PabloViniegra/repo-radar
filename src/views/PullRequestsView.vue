<script setup lang="ts">
import { computed, ref } from 'vue'
import TabBar from '@/components/ui/TabBar.vue'
import SkeletonRows from '@/components/ui/SkeletonRows.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import ErrorBanner from '@/components/ui/ErrorBanner.vue'
import PullRequestRow from '@/components/domain/PullRequestRow.vue'
import { useDashboardStore } from '@/stores/dashboard'

type Tab = 'review' | 'mine' | 'assigned'

const dashboard = useDashboardStore()
const tab = ref<Tab>(dashboard.reviewRequested.length ? 'review' : 'mine')

const tabs = computed(() => [
  { id: 'review' as const, label: 'Review requested', count: dashboard.reviewRequested.length, state: 'pending' as const },
  { id: 'mine' as const, label: 'Created by me', count: dashboard.myPrs.length },
  { id: 'assigned' as const, label: 'Assigned', count: dashboard.assignedPrs.length },
])

const list = computed(() => {
  const source = { review: dashboard.reviewRequested, mine: dashboard.myPrs, assigned: dashboard.assignedPrs }[tab.value]

  return [...source].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
})

const empty = computed(
  () =>
    ({
      review: { title: 'No reviews waiting', hint: 'Nobody is waiting on you.' },
      mine: { title: 'No open pull requests', hint: 'Pull requests you open will show up here.' },
      assigned: { title: 'Nothing assigned', hint: undefined },
    })[tab.value],
)
</script>

<template>
  <div class="page">
    <header class="page-header"><h1 class="t-headline-lg">Pull requests</h1></header>
    <ErrorBanner v-if="dashboard.error && dashboard.error.kind !== 'offline'" :error="dashboard.error" @retry="dashboard.sync()" />
    <TabBar v-model="tab" :tabs="tabs" />
    <SkeletonRows v-if="!dashboard.loaded" />
    <EmptyState v-else-if="!list.length" icon="git-pull-request" :title="empty.title" :hint="empty.hint" />
    <div v-else class="card list">
      <PullRequestRow v-for="pr in list" :key="pr.id" :pr="pr" />
    </div>
  </div>
</template>

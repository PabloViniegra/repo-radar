import { createRouter, createWebHashHistory } from 'vue-router'
import OverviewView from './views/OverviewView.vue'

export const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    { path: '/', name: 'overview', component: OverviewView },
    { path: '/pulls', name: 'pulls', component: () => import('./views/PullRequestsView.vue') },
    { path: '/actions', name: 'actions', component: () => import('./views/ActionsView.vue') },
    { path: '/issues', name: 'issues', component: () => import('./views/IssuesView.vue') },
    { path: '/health', name: 'health', component: () => import('./views/HealthView.vue') },
    { path: '/activity', name: 'activity', component: () => import('./views/ActivityView.vue') },
    { path: '/settings', name: 'settings', component: () => import('./views/SettingsView.vue') },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
})

import { createRouter, createWebHashHistory } from 'vue-router'

export const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    { path: '/', name: 'overview', component: () => import('./views/OverviewView.vue') },
    { path: '/pulls', name: 'pulls', component: () => import('./views/PullRequestsView.vue') },
    { path: '/actions', name: 'actions', component: () => import('./views/ActionsView.vue') },
    { path: '/issues', name: 'issues', component: () => import('./views/IssuesView.vue') },
    { path: '/settings', name: 'settings', component: () => import('./views/SettingsView.vue') },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
})

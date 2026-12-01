import { createApp } from 'vue'
import { createPinia } from 'pinia'
import { VueQueryPlugin } from '@tanstack/vue-query'
import '@fontsource-variable/hanken-grotesk'
import '@fontsource-variable/geist-mono'
import './styles/tokens.css'
import './styles/base.css'
import App from './App.vue'
import { router } from './router'
import { createQueryClient } from './queries/client'
import { useAuthStore } from './stores/auth'

const pinia = createPinia()
const queryClient = createQueryClient(() => useAuthStore(pinia).markExpired())

createApp(App).use(pinia).use(VueQueryPlugin, { queryClient }).use(router).mount('#app')

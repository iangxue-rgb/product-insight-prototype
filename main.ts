import { createApp } from 'vue'
import { createPinia } from 'pinia'
import 'element-plus/theme-chalk/dark/css-vars.css'
import 'element-plus/es/components/message/style/css'
import 'element-plus/es/components/message-box/style/css'
import '@/styles/index.scss'
import App from './App.vue'
import router from './router/index.ts'

async function bootstrap(): Promise<void> {
  if (import.meta.env.VITE_ENABLE_MOCK === 'true') {
    const { startMocks } = await import('./mocks/browser')
    await startMocks()
  }
  const app = createApp(App)
  app.use(createPinia())
  app.use(router)
  app.mount('#app')
}

void bootstrap().catch((error: unknown) => {
  console.error('Application startup failed', error)
  const root = document.querySelector('#app')
  if (root) root.textContent = '应用启动失败，请通过 localhost 或 HTTPS 访问，并检查浏览器是否允许 Service Worker。'
})

import { createApp } from 'vue'
import './app/styles/base.css'
import './app/styles/syntax.css'
import App from './App.vue'
import { contentRepositoryKey } from './catalog/ui/contentRepository.ts'
import { createHttpContentRepository } from './catalog/infrastructure/http/httpContentRepository.ts'
import router from './router/index.ts'

const app = createApp(App)

app.use(router)
app.provide(contentRepositoryKey, createHttpContentRepository(import.meta.env.BASE_URL))

app.mount('#app')

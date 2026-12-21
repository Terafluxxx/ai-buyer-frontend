import { createApp } from 'vue'
import App from './App.vue'
import router from './router'
import './assets/main.css'

const app = createApp(App).use(router)
// Не монтируем закрытое меню до завершения первого перехода.
router.isReady().then(() => app.mount('#app'))

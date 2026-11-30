import { createApp } from 'vue'
import { createPinia } from 'pinia'
import '../../design/design-system/tokens.css'
import '../../design/design-system/components/bundle.css'
import './styles.css'
import App from './App.vue'
import { createAppRouter } from './router'
import { initialTheme } from './theme'

document.documentElement.dataset.theme = initialTheme()
createApp(App).use(createPinia()).use(createAppRouter()).mount('#app')

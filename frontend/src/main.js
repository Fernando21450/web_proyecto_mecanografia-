import { createApp } from 'vue'
import { createPinia } from 'pinia'

import App from './App.vue'
import router from './router'
import { useTemaStore } from './stores/tema'
import './assets/main.css'

const app = createApp(App)
const pinia = createPinia()

// El orden importa: el router puede necesitar leer el estado de Pinia al navegar.
app.use(pinia)
app.use(router)

// El script de index.html ya aplicó la clase "dark" antes de montar Vue.
// Leemos ese estado para que el store refleje lo que el usuario ve desde el
// primer render, y no haya un cambio de tema visible al cargar.
useTemaStore(pinia).iniciar()

app.mount('#app')

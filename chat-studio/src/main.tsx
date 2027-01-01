import '@fontsource-variable/inter/wght.css'
import './index.css'
import { createRoot } from 'react-dom/client'
import { registerSW } from 'virtual:pwa-register'
import { App } from './App'

registerSW({ immediate: true })
void navigator.storage?.persist?.() // asks the browser not to clear projects by itself
createRoot(document.getElementById('root')!).render(<App />)

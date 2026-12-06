import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { registerSW } from 'virtual:pwa-register'
import './global.css'
import App from './App.tsx'
import { requestPersistentStorage } from './db/actions.ts'

// Service Worker を登録（新しい版があれば自動で更新）
registerSW({ immediate: true })
void requestPersistentStorage()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

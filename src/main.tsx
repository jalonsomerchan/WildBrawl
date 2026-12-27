import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
import { setup } from './engine/input'
setup()
import { useUI } from './store'
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  const sw = navigator.serviceWorker
  let updating = false
  sw.addEventListener('controllerchange', () => {
    if (!updating) return
    if (useUI.getState().page === 'home') location.reload()
    else sessionStorage.setItem('wild-update', 'yes')
  })
  sw.register('/sw.js').then((reg) => {
    const check = () => {
      if (sw.controller && reg.waiting && useUI.getState().page === 'home') {
        updating = true
        reg.waiting.postMessage({ type: 'SKIP_WAITING' })
      }
    }
    check()
    reg.onupdatefound = () =>
      reg.installing?.addEventListener('statechange', check)
    useUI.subscribe(check)
  })
}

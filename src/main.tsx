import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import './index.css'

// After a new deploy, a tab opened earlier may request lazily-loaded files that no longer
// exist. Reload once to pick up the new version (the guard prevents a reload loop).
window.addEventListener('vite:preloadError', (event) => {
  const lastReload = Number(sessionStorage.getItem('nomporejo_chunk_reload_at') || 0)
  if (Date.now() - lastReload < 10_000) return
  sessionStorage.setItem('nomporejo_chunk_reload_at', String(Date.now()))
  event.preventDefault()
  window.location.reload()
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
)

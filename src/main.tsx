import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { initBotId } from 'botid/client/core'
import './index.css'
import App from './App.tsx'

// Invisible bot check for the chat API (Vercel BotID).
initBotId({
  protect: [
    { path: '/api/session', method: 'POST' },
    { path: '/api/chat', method: 'POST' },
  ],
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

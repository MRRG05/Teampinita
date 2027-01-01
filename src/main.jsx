import React from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import './styles.css'
import './install'

createRoot(document.getElementById('root')).render(<App />)

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}))
  // Al tocar un aviso con la app abierta: se va a su página, salvo en mitad de una partida (se perdería el intento)
  navigator.serviceWorker.addEventListener('message', (e) => {
    if (e.data?.type === 'abrir' && !document.querySelector('.playing')) location.replace(e.data.url)
  })
}

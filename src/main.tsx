import '@fontsource-variable/hubot-sans/standard.css'
import '@fontsource-variable/commissioner/wght.css'
import '@fontsource-variable/reddit-mono/wght.css'
import './ui/tokens.css'
import './ui/base.css'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { aplicarTema, lerTema } from './ui/tema'

aplicarTema(lerTema())
createRoot(document.getElementById('raiz')!).render(<App />)

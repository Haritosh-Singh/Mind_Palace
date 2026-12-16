import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App, { Standalone } from './App.tsx'
import { study } from './utils/studyUrl'

if (import.meta.env.BASE_URL === '/study/' && location.hash.startsWith('#/')) {
  history.replaceState(history.state, '', study(location.hash.slice(2)))
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {import.meta.env.BASE_URL === '/study/' ? <App /> : <Standalone />}
  </StrictMode>,
)

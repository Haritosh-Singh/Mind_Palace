import { useAccount } from './services/account'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { ThemeProvider } from 'next-themes'
import '@fontsource-variable/inter'
import '@fontsource-variable/jetbrains-mono'
import './index.css'
import App, { Standalone } from './App.tsx'
import { study, subscribeToNavigation } from './utils/studyUrl'

function normalizeBookmark() {
  if (!location.hash.startsWith('#/')) return
  const target = study(location.hash.slice(2), import.meta.env.BASE_URL !== '/study/')
  history.replaceState(history.state, '', target)
}

// Normalize same-document bookmarks before the router reads the new history entry.
if (location.pathname === '/study/index.html' && location.search === '?page=generate') {
  history.replaceState(history.state, '', '/generate')
}
normalizeBookmark()
subscribeToNavigation(normalizeBookmark)

useAccount.setState({ local: import.meta.env.BASE_URL !== '/study/' })
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeProvider attribute="class" storageKey="keypalace-theme" defaultTheme="system" disableTransitionOnChange>
      {import.meta.env.BASE_URL === '/study/' ? <App /> : <Standalone />}
    </ThemeProvider>
  </StrictMode>,
)

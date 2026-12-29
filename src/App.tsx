import { WorkspaceLoading } from './components/WorkspaceLoading'
import { Billing } from './pages/Billing'
import { PremiumGuard } from './components/PremiumGuard'
import { useInstallation } from './hooks/useInstallation'
import { Analytics } from './pages/Analytics'
import { Settings } from './pages/Settings'
import { PrintSheet } from './components/PrintSheet'
import { useClock } from './hooks/useSpacedRepetition'
import { Reviews } from './pages/Reviews'
import { Walkthrough } from './pages/Walkthrough'
import { QuizPage } from './pages/QuizPage'
import { Recall } from './pages/Recall'
import { lazy, Suspense, useEffect, useSyncExternalStore } from 'react'
import { useWorkspace } from './hooks/useWorkspace'
import { UpgradeModal } from './components/UpgradeModal'
import { Navigate, Route, Routes } from 'react-router-dom'
import { Layout } from './components/Layout'
import { KeyRoom } from './components/KeyRoom/KeyRoom'
import { useSearchShortcut } from './hooks/useSearchShortcut'
import { Home as StudyHome } from './pages/StudyHome'
import { Learn } from './pages/Learn'
import { Palaces } from './pages/Palaces'
import { usePrefs, useUI } from './store/palaceStore'
import { StudyRouter } from './components/StudyRouter'
import { study, subscribeToNavigation } from './utils/studyUrl'
import './App.css'

const Generate = lazy(() => import('./pages/Generate'))

function App() {
  const active = usePrefs((state) => state.active)
  const { room, message } = useUI()

  useSearchShortcut()
  const installation = useInstallation()
  const palaces = useWorkspace()
  const palace =
    palaces?.find((p) => p.id === active) ??
    palaces?.find((p) => p.name === 'Mathematics') ??
    palaces?.[0]
  const now = useClock(palace)
  useEffect(() => {
    if (palace && !active) usePrefs.setState({ active: palace.id })
  }, [active, palace])
  if (palaces === undefined) return <WorkspaceLoading />
  if (!palaces || !palace)
    return (
      <div role="alert" className="empty">
        Unable to open your palaces. Check your connection or browser storage and reload.
      </div>
    )
  const workspace = { palaces, palace }
  return (
    <StudyRouter>
      <Layout workspace={workspace} now={now}>
        <Routes>
          <Route path="/" element={<StudyHome workspace={workspace} now={now} />} />
          <Route path="/billing" element={<Billing />} />
          <Route path="/trainer" element={<Learn workspace={workspace} />} />
          <Route path="/palaces" element={<Palaces workspace={workspace} />} />
          <Route
            path="/generate"
            element={
              <Suspense fallback={<p role="status">Opening generator…</p>}>
                <Generate />
              </Suspense>
            }
          />
          <Route path="/recall" element={<Recall key={palace.id} workspace={workspace} now={now} />} />
          <Route path="/quiz" element={<PremiumGuard mode="quiz"><QuizPage key={palace.id} workspace={workspace} /></PremiumGuard>} />
          <Route path="/walkthrough" element={<PremiumGuard mode="walkthrough"><Walkthrough key={palace.id} workspace={workspace} /></PremiumGuard>} />
          <Route path="/reviews" element={<PremiumGuard mode="reviews"><Reviews key={palace.id} workspace={workspace} now={now} /></PremiumGuard>} />
          <Route path="/progress" element={<Analytics workspace={workspace} now={now} />} />
          <Route
            path="/settings"
            element={<Settings installation={installation} workspace={workspace} />}
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Layout>
      <PrintSheet palace={palace} />
      {room && <KeyRoom key={palace.id + room} palace={palace} code={room} />}
      <UpgradeModal />
      {message && (
        <div className="toast" role="status">
          {message}
        </div>
      )}
    </StudyRouter>
  )
}

const Home = import.meta.env.BASE_URL === '/study/' ? null : lazy(() => import('./pages/Home'))

export function Standalone() {
  const inStudy = useSyncExternalStore(subscribeToNavigation, () =>
    location.pathname === '/generate' || new URLSearchParams(location.search).has('page'),
  )
  return inStudy || !Home ? <App /> : (
    <Suspense>
      <Home dashboard={study('/', true)} />
    </Suspense>
  )
}

export default App

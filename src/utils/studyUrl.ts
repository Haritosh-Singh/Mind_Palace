export const studyPaths: Record<string, string> = {
  palaces: '/my-palaces',
  generate: '/ai-palace',
  trainer: '/keyboard-trainer',
  recall: '/recall',
  quiz: '/quiz',
  reviews: '/spaced-repetition',
  walkthrough: '/walkthrough',
  settings: '/settings',
  progress: '/progress',
  billing: '/billing',
}

export function study(path: string, standalone = false) {
  const page = path.replace(/^\//, '')
  if (!standalone && studyPaths[page]) return studyPaths[page]
  if (page === 'generate') return '/generate'
  const query = `?page=${encodeURIComponent(page)}`
  // In standalone mode, an empty page distinguishes the dashboard from the landing page.
  return standalone ? '/' + query : '/study/index.html' + (page ? query : '')
}

export function subscribeToNavigation(listener: () => void) {
  window.addEventListener('popstate', listener)
  window.addEventListener('hashchange', listener)
  return () => {
    window.removeEventListener('popstate', listener)
    window.removeEventListener('hashchange', listener)
  }
}

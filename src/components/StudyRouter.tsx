import { useLayoutEffect, useState, type ReactNode } from 'react'
import { Router, type Navigator, type To } from 'react-router-dom'
import { study } from '../utils/studyUrl'

function readPage() {
  if (window.location.pathname === '/keyboard-trainer') return '/trainer'
  return '/' + (new URLSearchParams(window.location.search).get('page') ?? '')
}

function createHref(to: To) {
  return study(typeof to === 'string' ? to : to.pathname ?? '/')
}

// Keep every study view reloadable from the same static document without hash selectors.
export function StudyRouter({ children }: { children: ReactNode }) {
  const [page, setPage] = useState(readPage)
  useLayoutEffect(() => {
    const sync = () => setPage(readPage())
    window.addEventListener('popstate', sync)
    return () => window.removeEventListener('popstate', sync)
  }, [])

  const [navigator] = useState<Navigator>(() => ({
    createHref,
    go: (delta) => history.go(delta),
    push(to, state) {
      history.pushState(state, '', createHref(to))
      setPage(readPage())
    },
    replace(to, state) {
      history.replaceState(state, '', createHref(to))
      setPage(readPage())
    },
  }))

  return <Router location={{ pathname: page }} navigator={navigator}>{children}</Router>
}

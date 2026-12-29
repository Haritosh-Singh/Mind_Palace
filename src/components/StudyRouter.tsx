import { useLayoutEffect, useState, type ReactNode } from 'react'
import { Router, type Navigator, type To } from 'react-router-dom'
import { study, studyPaths, subscribeToNavigation } from '../utils/studyUrl'

function readPage() {
  if (window.location.pathname === '/generate') return '/generate'
  const route = Object.entries(studyPaths).find(([, url]) => url === location.pathname)
  if (route) return '/' + route[0]
  return '/' + (new URLSearchParams(window.location.search).get('page') ?? '')
}

function createHref(to: To) {
  const path = typeof to === 'string' ? to : to.pathname ?? '/'
  return study(path, import.meta.env.BASE_URL !== '/study/')
}

// Keep every study view reloadable from the same static document without hash selectors.
export function StudyRouter({ children }: { children: ReactNode }) {
  const [page, setPage] = useState(readPage)
  useLayoutEffect(() => subscribeToNavigation(() => setPage(readPage())), [])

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

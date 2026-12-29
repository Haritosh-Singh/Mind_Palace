import { create } from 'zustand'
import type { Access } from './entitlements'
import type { Palace } from '../types'
import { usePrefs, useUI, notify } from '../store/palaceStore'

export type Profile = {
  id: string
  name: string
  email: string
  avatar: string | null
  theme: string
  preferredProvider: string | null
  preferences: { active?: string; physical?: boolean; collapsed?: boolean; analytics?: boolean }
}
export type SessionProgress = { codes: string[]; results: import('../types').Rating[] }
export type Account = {
  sessions: Record<string, SessionProgress>
  profile: Profile
  access: Access
  palaces: Palace[]
  positions: Record<string, number>
}
interface Session {
  local: boolean
  account?: Account
  error?: string
  upgrade?: string
}
export const useAccount = create<Session>(() => ({ local: false }))
export function upgrade(feature: string) {
  useAccount.setState({ upgrade: feature })
}

export async function api<T>(path: string, method = 'GET', body?: unknown, signal?: AbortSignal): Promise<T> {
  const id = useAccount.getState().account?.profile.id
  const response = await fetch('/api/' + path, {
    method,
    cache: 'no-store',
    credentials: 'same-origin',
    signal,
    keepalive: method === 'PATCH' && (path === 'me' || path.startsWith('progress/')),
    headers: { 'Content-Type': 'application/json', ...(id ? { 'X-Workspace': id } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  if (response.status === 401) {
    useAccount.setState({ account: undefined })
    location.replace('/login')
    throw new Error('Your session expired. Sign in again.')
  }
  const result = await response.json()
  if (!response.ok) {
    if (response.status === 403) upgrade(result.error)
    throw new Error(result.error || 'Request failed. Try again.')
  }
  return result
}

let request = 0
let applying = false
export async function syncWorkspace() {
  const ticket = ++request
  const next = await api<Account>('me')
  if (ticket !== request) return
  const previous = useAccount.getState().account
  if (previous && previous.profile.id !== next.profile.id) {
    location.reload()
    return
  }
  applying = true
  try {
    const prefs = next.profile.preferences
    const active = next.palaces.find((p) => p.id === prefs.active)?.id || next.palaces[0]?.id || ''
    usePrefs.setState({
      active,
      physical: prefs.physical ?? true,
      collapsed: prefs.collapsed ?? false,
      positions: next.positions,
    })
    useAccount.setState({ account: next, error: undefined })
  } finally {
    applying = false
  }
}

export function watchWorkspace() {
  if (useAccount.getState().local) return
  function refresh() {
    if (document.hidden) return
    if (useUI.getState().room) {
      void api('entitlements').catch(() => notify('Could not verify the current session.'))
      return
    }
    void syncWorkspace().catch(() =>
      useAccount.setState({ error: 'Could not sync your workspace. Check your connection and retry.' }),
    )
  }
  const channel = 'BroadcastChannel' in window ? new BroadcastChannel('keypalace-session') : null
  if (channel)
    channel.onmessage = (event) => {
      if (event.data === 'signed-out') {
        useAccount.setState({ account: undefined, upgrade: undefined })
        location.replace('/login')
      }
    }
  function diagnostic() {
    if (useAccount.getState().account?.profile.preferences.analytics)
      void api('diagnostics', 'POST', {}).catch(() => {})
  }
  window.addEventListener('error', diagnostic)
  window.addEventListener('pageshow', refresh)
  refresh()
  const timer = setInterval(refresh, 30000)
  document.addEventListener('visibilitychange', refresh)
  const unsubscribe = usePrefs.subscribe((next, previous) => {
    const account = useAccount.getState().account
    if (!account || applying) return
    const { active, physical, collapsed, positions } = next
    if (previous.active !== active || previous.physical !== physical || previous.collapsed !== collapsed) {
      void api('me', 'PATCH', { preferences: { active, physical, collapsed } }).catch(() =>
        notify('Preferences could not sync.'),
      )
    }
    if (previous.positions[active] !== positions[active] && positions[active] !== undefined) {
      void api('progress/walkthrough', 'PATCH', { palaceId: active, position: positions[active] }).catch(() =>
        notify('Could not save your position.'),
      )
    }
  })
  return () => {
    clearInterval(timer)
    channel?.close()
    window.removeEventListener('error', diagnostic)
    window.removeEventListener('pageshow', refresh)
    unsubscribe()
    document.removeEventListener('visibilitychange', refresh)
  }
}

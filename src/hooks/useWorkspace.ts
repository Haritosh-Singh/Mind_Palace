import { useTheme } from 'next-themes'
import { useEffect, useRef } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { api, useAccount, watchWorkspace } from '../services/account'
import { loadPalaces } from '../utils/db'

export function useWorkspace() {
  const { account, local, error } = useAccount()
  const offline = useLiveQuery(() => (local ? loadPalaces().catch(() => null) : undefined), [local])
  useEffect(watchWorkspace, [])
  const { theme, setTheme } = useTheme()
  const synced = useRef<string | null>(null)
  const remote = account?.profile.theme
  useEffect(() => {
    if (!remote || !theme) return
    if (synced.current !== remote) {
      synced.current = remote
      if (remote !== theme) setTheme(remote)
    } else if (theme !== remote) {
      void api('me', 'PATCH', { theme }).catch(() =>
        useAccount.setState({ error: 'Could not save the theme.' }),
      )
    }
  }, [theme, remote, setTheme])
  return local ? offline : (account?.palaces ?? (error ? null : undefined))
}

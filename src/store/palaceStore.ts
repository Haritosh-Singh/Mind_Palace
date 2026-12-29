import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface Preferences {
  active: string
  physical: boolean
  collapsed: boolean
  positions: Record<string, number>
}
export const usePrefs = create(
  persist<Preferences>(
    () => ({
      active: '',
      physical: true,
      collapsed: false,
      positions: {},
    }),
    {
      name: 'keypalace-preferences',
      version: 1,
      migrate(saved) {
        const { dark, ...preferences } = saved as Preferences & { dark?: boolean }
        // The old study app saved a separate flag. An explicit dashboard choice takes precedence.
        if (dark && !localStorage.getItem('keypalace-theme')) {
          localStorage.setItem('keypalace-theme', 'dark')
        }
        return preferences
      },
    },
  ),
)

interface UI {
  room: string
  message: string
  search: boolean
  help: boolean
}
export const useUI = create<UI>(() => ({ room: '', message: '', search: false, help: false }))
export function openRoom(room: string) {
  useUI.setState({ room })
}
export function selectPalace(active: string) {
  openRoom('')
  usePrefs.setState({ active })
}

let timeout: number
export function notify(message: string) {
  useUI.setState({ message })
  window.clearTimeout(timeout)
  timeout = window.setTimeout(() => useUI.setState({ message: '' }), 3200)
}

export function errorText(error: unknown) {
  if (error instanceof Error && error.name === 'Error') return error.message
  return 'Could not save on this device. Check browser storage space and permissions.'
}

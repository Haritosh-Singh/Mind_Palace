import { useEffect } from 'react'
import { usePrefs, useUI } from '../store/palaceStore'
import { isEditing } from './usePhysicalKeyboard'
export function useSearchShortcut() {
  useEffect(() => {
    function search(e: KeyboardEvent) {
      if (
        usePrefs.getState().physical &&
        !e.isComposing &&
        !e.defaultPrevented &&
        e.code === 'KeyK' &&
        (e.ctrlKey || e.metaKey) &&
        !e.altKey &&
        !e.shiftKey &&
        !isEditing(e.target) &&
        !document.querySelector('dialog[open], .session')
      ) {
        e.preventDefault()
        useUI.setState({ search: true })
      }
    }
    window.addEventListener('keydown', search)
    return () => window.removeEventListener('keydown', search)
  }, [])
}

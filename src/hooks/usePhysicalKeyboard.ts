import { useEffect, useState } from 'react'
import { keyByCode } from '../data/keyLayout'
import { usePrefs } from '../store/palaceStore'

export function isEditing(target: EventTarget | null) {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable || !!target.closest('input, textarea, select, [role="textbox"]'))
  )
}

export function usePhysicalKeyboard(active: boolean, open?: (code: string) => void) {
  const enabled = usePrefs((state) => state.physical)
  const [pressed, setPressed] = useState<string[]>([])
  useEffect(() => {
    if (!enabled || !active) return
    function reset() {
      setPressed([])
    }
    function down(event: KeyboardEvent) {
      const { code, target } = event
      if (
        event.defaultPrevented ||
        event.isComposing ||
        isEditing(target) ||
        document.querySelector('dialog[open]') ||
        !keyByCode.has(code)
      )
        return
      const modifier = /^(Control|Shift|Alt|Meta)/.test(code)
      if (!modifier && (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey)) return
      const action = target instanceof HTMLElement && target.closest('button,a,summary')
      if (action && ['Space', 'Enter', 'NumpadEnter'].includes(code)) return
      // Keep browser and OS shortcuts, focus traversal and lock controls native.
      const reserved =
        modifier ||
        /^(F\d+|Tab|Escape|CapsLock|NumLock|ScrollLock|PrintScreen|Pause|ContextMenu)$/.test(code)
      if (!reserved && (open || code.startsWith('Arrow') || code === 'Space')) event.preventDefault()
      if (event.repeat) return
      setPressed((list) => [...list.filter((c) => c !== code), code])
      if (!reserved) open?.(code)
    }
    function up(event: KeyboardEvent) {
      setPressed((list) => list.filter((c) => c !== event.code))
    }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', reset)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', reset)
    }
  }, [enabled, active, open])
  return active && enabled ? pressed : []
}

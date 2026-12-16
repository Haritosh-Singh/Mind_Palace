import { useEffect, useState, useSyncExternalStore, type CSSProperties, type RefObject } from 'react'
import { useInView } from 'framer-motion'
import { keyByCode, keyLayout } from '../../data/keyLayout'
import { mathematics } from '../../data/starter'

const extra: Record<string, [string, string]> = {
  F: ['Newton’s second law', 'ΣF = ma'],
  G: ['Gravitation', 'F = Gm₁m₂ / r²'],
  H: ['Hooke’s law', 'F = −kx'],
  J: ['Joule heating', 'P = I²R'],
  K: ['Kinetic energy', 'K = ½mv²'],
  N: ['Amount of substance', 'n = m / M'],
  O: ['Ohm’s law', 'V = IR'],
  R: ['Resistance', 'R = ρL / A'],
  U: ['Potential energy', 'U = mgh'],
  V: ['Volume of a sphere', 'V = 4πr³ / 3'],
  W: ['Work by a constant force', 'W = Fd cos θ'],
  X: ['X-intercept', 'y = 0'],
  Y: ['Y-intercept', 'x = 0'],
  Z: ['Z-score', 'z = (x − μ) / σ'],
}

export const concepts = new Map<string, {title: string; concept: string}>(
  mathematics.map(item => [item.code, item]),
)
for (const [letter, [title, concept]] of Object.entries(extra)) {
  concepts.set('Key' + letter, { title, concept })
}

export const letters = keyLayout.filter(k => k.code.startsWith('Key'))
export const keyStyles = keyLayout.map(k => ({
  '--x': k.x, '--y': k.y, '--w': k.width, '--h': k.height,
  '--col': k.x - 1.5, '--row': k.row - 2,
} as CSSProperties))

export function useMedia(query: string) {
  return useSyncExternalStore(
    notify => {
      const media = matchMedia(query)
      media.addEventListener('change', notify)
      return () => media.removeEventListener('change', notify)
    },
    () => matchMedia(query).matches,
    () => false,
  )
}

// Observe the visible example only. Never cancel a physical key or browser shortcut.
export function useDemoKey(ref: RefObject<HTMLElement | null>, lettersOnly = false) {
  const visible = useInView(ref)
  const [code, select] = useState('KeyQ')
  const [pressed, press] = useState('')
  useEffect(() => {
    if (!visible) return
    function handle(e: KeyboardEvent) {
      if (e.defaultPrevented || e.isComposing || e.repeat || e.altKey || e.ctrlKey || e.metaKey ||
        ['Tab', 'Shift', 'Escape'].includes(e.key) || !keyByCode.has(e.code) ||
        (lettersOnly && !e.code.startsWith('Key'))) return
      if (e.target instanceof Element &&
        (e.target.closest('input, textarea, select, [contenteditable], [role="textbox"]') ||
         (e.target.closest('a, button') && ['Enter', 'Space'].includes(e.code)))) return
      select(e.code)
      press(e.code)
    }
    const release = () => press('')
    window.addEventListener('keydown', handle)
    window.addEventListener('keyup', release)
    window.addEventListener('blur', release)
    return () => {
      window.removeEventListener('keydown', handle)
      window.removeEventListener('keyup', release)
      window.removeEventListener('blur', release)
    }
  }, [visible, lettersOnly])
  return { code: lettersOnly && !code.startsWith('Key') ? 'KeyQ' : code, select, pressed }
}

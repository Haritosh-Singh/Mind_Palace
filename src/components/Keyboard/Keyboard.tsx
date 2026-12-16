import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { keys, keyByCode, units } from '../../data/keyLayout'
import { usePhysicalKeyboard } from '../../hooks/usePhysicalKeyboard'
import { openRoom, useUI } from '../../store/palaceStore'
import type { Palace } from '../../types'
import { Key } from './Key'
import './Keyboard.css'

export function Legend() {
  return (
    <div className="legend">
      <span className="green">Mastered</span>
      <span className="yellow">Learning</span>
      <span className="red">Needs practice</span>
      <span className="gray">Empty</span>
    </div>
  )
}

export function Keyboard({
  palace,
  selected,
  interactive = false,
  onSelect,
  sync = false,
  hidden = false,
}: {
  palace: Palace
  selected?: string
  interactive?: boolean
  onSelect?: (code: string) => void
  sync?: boolean
  hidden?: boolean
}) {
  const open = useUI((s) => s.room)
  const highlight = selected || open
  const select = onSelect ?? (interactive ? openRoom : undefined)
  const pressed = usePhysicalKeyboard(sync, select)
  const [focus, setFocus] = useState('Escape')
  const viewport = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const area = viewport.current
    if (!area || !highlight || area.scrollWidth <= area.clientWidth) return
    const cap = area.querySelector<HTMLButtonElement>(`[data-code="${highlight}"]`)
    if (cap) area.scrollLeft = cap.offsetLeft + cap.offsetWidth / 2 - area.clientWidth / 2
  }, [highlight])

  // Arrow navigation while tabbed into the keyboard follows the nearest key centre.
  function move(event: KeyboardEvent<HTMLDivElement>) {
    const code = (event.target as HTMLElement).dataset.code
    const origin = keyByCode.get(code ?? '')
    if (
      !origin ||
      !event.key.startsWith('Arrow') ||
      event.ctrlKey ||
      event.altKey ||
      event.metaKey ||
      event.shiftKey
    )
      return
    event.preventDefault()
    const horizontal = ['ArrowLeft', 'ArrowRight'].includes(event.key)
    const sign = ['ArrowRight', 'ArrowDown'].includes(event.key) ? 1 : -1
    let best = Infinity
    let next = origin
    for (const item of keys) {
      const dx = item.x - origin.x + (item.width - origin.width) / 2
      const dy = item.y - origin.y + (item.height - origin.height) / 2
      const forward = sign * (horizontal ? dx : dy)
      const cross = Math.abs(horizontal ? dy : dx)
      if (forward < 0.5 || (horizontal && cross > 0.5)) continue
      const score = forward + cross * (horizontal ? 3 : 0.75)
      if (score < best) {
        best = score
        next = item
      }
    }
    event.currentTarget.querySelector<HTMLButtonElement>(`[data-code="${next.code}"]`)?.focus()
  }

  return (
    <div
      className="keyboard-scroll"
      ref={viewport}
      role="group"
      aria-label="104-key keyboard"
      onKeyDown={select ? move : undefined}
      onFocus={(e) => {
        if (e.target.dataset.code) setFocus(e.target.dataset.code)
      }}
    >
      <div className="keyboard-frame">
        <div className="keyboard" style={{ aspectRatio: units + ' / 6.35' }}>
          {keys.map((item) => (
            <Key
              key={item.code}
              item={item}
              focusable={item.code === focus}
              room={hidden ? undefined : palace.rooms[item.code]}
              selected={highlight === item.code}
              pressed={pressed.includes(item.code)}
              onSelect={select}
            />
          ))}
        </div>
      </div>
    </div>
  )
}

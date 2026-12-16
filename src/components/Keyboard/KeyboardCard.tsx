import { useEffect, useState } from 'react'
import { Maximize2, Minimize2 } from 'lucide-react'
import { Keyboard, Legend } from './Keyboard'
import type { Palace } from '../../types'

export function KeyboardCard({
  palace,
  title = 'Keyboard overview',
  sync = true,
}: {
  palace: Palace
  title?: string
  sync?: boolean
}) {
  const [expanded, setExpanded] = useState(false)
  useEffect(() => {
    if (!expanded) return
    function exit(e: KeyboardEvent) {
      if (e.key === 'Escape' && !document.querySelector('dialog[open]')) setExpanded(false)
    }
    window.addEventListener('keydown', exit)
    return () => window.removeEventListener('keydown', exit)
  }, [expanded])
  return (
    <section className={'card keyboard-card' + (expanded ? ' expanded' : '')}>
      <div className="row board-head">
        <h2>{title}</h2>
        <Legend />
        <button
          className="icon"
          onClick={() => setExpanded(!expanded)}
          aria-label={expanded ? 'Restore keyboard' : 'Expand keyboard'}
          title={expanded ? 'Restore keyboard' : 'Expand keyboard'}
        >
          {expanded ? <Minimize2 /> : <Maximize2 />}
        </button>
      </div>
      <Keyboard palace={palace} interactive sync={sync} />
    </section>
  )
}

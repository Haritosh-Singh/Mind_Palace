import { useEffect, useState } from 'react'
import { Keyboard as KeyboardIcon, Maximize, Minimize } from 'lucide-react'
import { Keyboard } from './Keyboard'
import { Legend } from './KeyFace'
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
    <section className={'card overview' + (expanded ? ' expanded' : '')}>
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="mr-auto flex items-center gap-2">
          <KeyboardIcon size={21} className="muted" />
          {title}
        </h2>
        <Legend />
        <button
          className="tool border"
          onClick={() => setExpanded(!expanded)}
          aria-label={expanded ? 'Restore keyboard' : 'Expand keyboard'}
          title={expanded ? 'Restore keyboard' : 'Expand keyboard'}
        >
          {expanded ? <Minimize /> : <Maximize />}
        </button>
      </div>
      <Keyboard palace={palace} interactive sync={sync} />
    </section>
  )
}

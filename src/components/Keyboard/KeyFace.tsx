import { Menu, PanelsTopLeft } from 'lucide-react'
import { levels } from '../../types'

export function KeyFace({ label }: { label: string }) {
  return (
    <span className={label.length > 1 ? 'cap-label' : ''}>
      {label === 'Win' ? (
        <PanelsTopLeft size={14} />
      ) : label === 'Menu' ? (
        <Menu size={14} />
      ) : (
        label
      )}
    </span>
  )
}

export function Legend() {
  return (
    <div className="legend">
      {[...levels, 'Empty'].map((label) => (
        <span key={label} data-status={label}>
          <i className="dot" />
          {label}
        </span>
      ))}
    </div>
  )
}

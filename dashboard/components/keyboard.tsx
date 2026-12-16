import { Keyboard, Maximize, Minimize, PanelsTopLeft, Menu } from 'lucide-react'
import { keys } from '../../src/data/keyLayout'
import {
  levels,
  type PhysicalKey,
  type Palace,
  type Room,
} from '../../src/types'
export function placement(k: PhysicalKey) {
  return {
    gridColumn: `${Math.round(k.x * 8) + 1} / span ${k.width * 8}`,
    gridRow: `${k.y ? Math.floor(k.y) + 2 : 1} / span ${k.height}`,
  }
}
const labels: Record<string, string> = {
  ScrollLock: 'ScrLk',
  NumLock: 'Num',
  CapsLock: 'Caps',
  NumpadEnter: 'Ent',
}
function neighbor(k: PhysicalKey, arrow: string) {
  const vertical = ['ArrowUp', 'ArrowDown'].includes(arrow)
  const direction = ['ArrowUp', 'ArrowLeft'].includes(arrow) ? -1 : 1
  const score = (t: PhysicalKey) => {
    const dx = t.x + t.width / 2 - k.x - k.width / 2,
      dy = t.y + t.height / 2 - k.y - k.height / 2
    const forward = (vertical ? dy : dx) * direction
    const offset = vertical
      ? Math.max(0, Math.abs(dx) - t.width / 2)
      : Math.max(0, Math.abs(dy) - t.height / 2)
    return forward <= 0 || (!vertical && offset > 0)
      ? Infinity
      : forward + offset * 3
  }
  return keys
    .filter((t) => Number.isFinite(score(t)))
    .sort((a, b) => score(a) - score(b))[0]
}
export function KeyCap({
  item: k,
  room,
  selected,
  open,
}: {
  item: PhysicalKey
  room?: Room
  selected: boolean
  open: () => void
}) {
  const label = labels[k.code] || k.label
  const tip = `${k.name}: ${room?.title || 'Empty'}`
  return (
    <button
      id={'cap-' + k.code}
      data-status={room?.mastery}
      aria-label={tip}
      aria-pressed={selected}
      data-tip={tip}
      style={placement(k)}
      className="cap"
      onClick={open}
      onKeyDown={(e) => {
        if (e.key.startsWith('Arrow')) {
          e.preventDefault()
          e.stopPropagation()
          const next = neighbor(k, e.key)
          if (next) document.getElementById('cap-' + next.code)?.focus()
        }
      }}
    >
      <span className={label.length > 1 ? 'small' : ''}>
        {label === 'Win' ? (
          <PanelsTopLeft size={14} />
        ) : label === 'Menu' ? (
          <Menu size={14} />
        ) : (
          label
        )}
      </span>
    </button>
  )
}
export function KeyboardOverview({
  palace,
  selected,
  open,
  full,
  expand,
}: {
  palace: Palace
  selected: string
  open: (code: string) => void
  full: boolean
  expand: () => void
}) {
  return (
    <section className={full ? 'card overview expanded' : 'card overview'}>
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="mr-auto flex items-center gap-2 text-lg font-semibold tracking-tight">
          <Keyboard size={21} className="text-muted-foreground" />
          Keyboard overview
        </h2>
        <div className="legend">
          {[...levels, 'Empty'].map((label) => (
            <span key={label} data-status={label}>
              <i className="dot" />
              {label}
            </span>
          ))}
        </div>
        <button
          aria-label={full ? 'Exit fullscreen' : 'Fullscreen'}
          onClick={expand}
          className="tool border"
        >
          {full ? <Minimize /> : <Maximize />}
        </button>
      </div>
      <div className="scroll">
        <div
          className="board font-mono"
          role="group"
          aria-label="Dell KB216 keyboard"
        >
          {keys.map((k) => (
            <KeyCap
              key={k.code}
              item={k}
              room={palace.rooms[k.code]}
              selected={selected === k.code}
              open={() => open(k.code)}
            />
          ))}
        </div>
      </div>
    </section>
  )
}

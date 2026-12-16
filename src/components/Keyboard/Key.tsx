import { tone } from '../../utils/format'
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Menu } from 'lucide-react'
import type { PhysicalKey, Room } from '../../types'
import { units } from '../../data/keyLayout'

const arrows: Record<string, typeof ArrowUp> = {
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ContextMenu: Menu,
}

export function Key({
  item,
  room,
  selected,
  pressed,
  onSelect,
  focusable,
}: {
  item: PhysicalKey
  room?: Room
  selected: boolean
  pressed: boolean
  focusable: boolean
  onSelect?: (code: string) => void
}) {
  const { code, x, y, width, height, label, name } = item
  const Icon = arrows[code]
  const description =
    name + (room ? ' · ' + room.title + ' · ' + room.mastery : onSelect ? ' · Empty' : '')
  return (
    <button
      type="button"
      className={`cap ${tone(room)} ${selected ? 'selected' : ''} ${pressed ? 'pressed' : ''}`}
      style={{
        left: (x * 100) / units + '%',
        top: (y * 100) / 6.35 + '%',
        width: (width * 100) / units + '%',
        height: (height * 100) / 6.35 + '%',
      }}
      data-code={code}
      disabled={!onSelect}
      aria-label={description}
      aria-pressed={selected}
      title={description}
      tabIndex={focusable ? 0 : -1}
      onClick={() => onSelect?.(code)}
    >
      <span className={label.length > 4 && width < 1.5 ? 'tiny' : label.length > 1 ? 'word' : ''}>
        {Icon ? <Icon size="1.25em" /> : label === 'Win' ? <i className="windows" /> : label}
      </span>
    </button>
  )
}

import { tone } from '../../utils/format'
import { KeyFace } from './KeyFace'
import type { PhysicalKey, Room } from '../../types'
import { keyLabel, placement } from '../../data/keyLayout'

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
  const { code, name } = item
  const description =
    name + (room ? ' · ' + room.title + ' · ' + room.mastery : onSelect ? ' · Empty' : '')
  return (
    <button
      type="button"
      className={`cap ${tone(room)} ${selected ? 'selected' : ''} ${pressed ? 'pressed' : ''}`}
      style={placement(item)}
      data-status={room?.mastery}
      data-code={code}
      disabled={!onSelect}
      aria-label={description}
      aria-pressed={selected}
      title={description}
      tabIndex={focusable ? 0 : -1}
      onClick={() => onSelect?.(code)}
    >
      <KeyFace label={keyLabel(item)} />
    </button>
  )
}

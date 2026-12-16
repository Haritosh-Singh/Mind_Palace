import { useEffect, useRef, type Dispatch, type SetStateAction } from 'react'
import {
  Keyboard,
  Maximize,
  Minimize,
  PanelsTopLeft,
  Menu,
  ArrowUpRight,
} from 'lucide-react'
import { keys, keyByCode } from '../../src/data/keyLayout'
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
export type Preview = {
  code: string
  source: 'hover' | 'focus' | 'physical' | 'pinned'
} | null

type SetPreview = Dispatch<SetStateAction<Preview>>

function ConceptPreview({
  preview,
  room,
}: {
  preview: NonNullable<Preview>
  room?: Room
}) {
  const key = keyByCode.get(preview.code)!
  const label = labels[key.code] || key.label
  return (
    <div className="preview-anchor">
      <div
        id="concept-preview"
        className="concept-card"
        data-status={room?.mastery}
      >
        <div className="flex items-center gap-4">
          <kbd className="preview-cap font-mono" data-long={label.length > 2}>
            {label}
          </kbd>
          <div className="flex min-w-0 flex-col items-start gap-1.5">
            <h3 className="line-clamp-2 text-lg leading-tight font-semibold tracking-tight">
              {room?.title || 'Empty key'}
            </h3>
            {room ? (
              <span className="status-badge">
                <i className="dot" />
                {room.mastery}
              </span>
            ) : (
              <p className="text-sm text-muted-foreground">
                Add a concept in Keyboard Trainer
              </p>
            )}
          </div>
        </div>
        {room && (
          <>
            <p className="formula font-mono">
              {room.formula || room.shortNote || room.explanation}
            </p>
            {room.mnemonic && (
              <p className="line-clamp-2 text-sm text-muted-foreground">
                {room.mnemonic}
              </p>
            )}
          </>
        )}
        {preview.source === 'pinned' && (
          <a id="trainer-link" href={`/keyboard-trainer?key=${key.code}`}>
            Open in Keyboard Trainer <ArrowUpRight size={15} />
          </a>
        )}
      </div>
    </div>
  )
}

function KeyCap({
  item: k,
  room,
  selected,
  pinned,
  setPreview,
  hover,
  leave,
}: {
  item: PhysicalKey
  room?: Room
  selected: boolean
  pinned: boolean
  setPreview: SetPreview
  hover: () => void
  leave: () => void
}) {
  const label = labels[k.code] || k.label
  const tip = `${k.name}: ${room?.title || 'Empty'}`
  return (
    <button
      id={'cap-' + k.code}
      data-status={room?.mastery}
      aria-label={tip}
      aria-expanded={selected}
      aria-controls={selected ? 'concept-preview' : undefined}
      style={placement(k)}
      className="cap"
      onPointerEnter={(e) => {
        if (e.pointerType === 'mouse') hover()
      }}
      onPointerLeave={leave}
      onFocus={(e) => {
        if (e.currentTarget.matches(':focus-visible')) {
          leave()
          setPreview({ code: k.code, source: 'focus' })
        }
      }}
      onClick={() => {
        leave()
        setPreview({ code: k.code, source: 'pinned' })
      }}
      onKeyDown={(e) => {
        if (pinned && e.key === 'Tab' && !e.shiftKey) {
          e.preventDefault()
          document.getElementById('trainer-link')?.focus()
        }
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
  preview,
  setPreview,
  full,
  expand,
}: {
  palace: Palace
  preview: Preview
  setPreview: SetPreview
  full: boolean
  expand: () => void
}) {
  const timer = useRef<number | undefined>(undefined)
  function leave() {
    window.clearTimeout(timer.current)
    setPreview((current) => (current?.source === 'hover' ? null : current))
  }
  function hover(code: string) {
    window.clearTimeout(timer.current)
    if (preview?.source === 'pinned') return
    timer.current = window.setTimeout(
      () => setPreview({ code, source: 'hover' }),
      80,
    )
  }
  useEffect(() => {
    const cancelHover = () => window.clearTimeout(timer.current)
    function dismiss(event: Event) {
      cancelHover()
      if (!(
        event.target instanceof Element &&
        event.target.closest('.cap, #trainer-link')
      )) {
        setPreview(null)
      }
    }
    document.addEventListener('keydown', cancelHover, true)
    document.addEventListener('pointerdown', dismiss)
    document.addEventListener('focusin', dismiss)
    return () => {
      cancelHover()
      document.removeEventListener('keydown', cancelHover, true)
      document.removeEventListener('pointerdown', dismiss)
      document.removeEventListener('focusin', dismiss)
    }
  }, [setPreview])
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
          id="fullscreen"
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
              selected={preview?.code === k.code}
              pinned={preview?.source === 'pinned' && preview.code === k.code}
              setPreview={setPreview}
              hover={() => hover(k.code)}
              leave={leave}
            />
          ))}
        </div>
      </div>
      <div
        aria-live="polite"
        aria-atomic="true"
        onKeyDown={(event) => {
          if (!preview || event.key !== 'Tab') return
          const index = keys.findIndex((key) => key.code === preview.code)
          const next = keys[index + (event.shiftKey ? 0 : 1)]
          if (next) {
            event.preventDefault()
            document.getElementById('cap-' + next.code)?.focus()
          }
        }}
      >
        {preview && (
          <ConceptPreview
            key={preview.code}
            preview={preview}
            room={palace.rooms[preview.code]}
          />
        )}
      </div>
    </section>
  )
}

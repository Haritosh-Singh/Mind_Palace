import { motion, type MotionValue } from 'framer-motion'
import { CircleCheck } from 'lucide-react'
import { keyByCode, keyLayout, units } from '../../data/keyLayout'
import { concepts, keyStyles, letters } from './demo'
import type { CSSProperties, KeyboardEvent, ReactNode } from 'react'

export function Formula({ code = 'KeyQ' }: { code?: string }) {
  const text = concepts.get(code)?.concept
  if (code !== 'KeyQ') return <span className="kp-expression">{text}</span>
  return (
    <span className="kp-equation">
      <span className="sr-only">{text}</span>
      <span aria-hidden>x =</span>
      <span aria-hidden><span>−b ± √<span className="kp-radical">b² − 4ac</span></span><span>2a</span></span>
    </span>
  )
}

export function Parabola({ progress }: { progress?: MotionValue<number> }) {
  return (
    <svg viewBox="0 0 152 100" className="kp-parabola" aria-label="A parabola crosses the x-axis at two roots" role="img">
      <path d="M4 52H148m-5 -4 5 4 -5 4 M76 98V4m-4 5 4 -5 4 5" fill="none" stroke="#808088" />
      <motion.path d="M16 10Q76 154 136 10" fill="none" stroke="var(--signal)" strokeWidth="3"
        style={progress ? { pathLength: progress } : undefined} />
      <motion.g style={{ opacity: progress ?? 1 }}>
        {[37.27, 114.73].map(x => <circle key={x} cx={x} cy="52" r="4" fill="white" stroke="var(--accent)" strokeWidth="2" />)}
      </motion.g>
    </svg>
  )
}

export function Concept({ code, children }: { code: string; children?: ReactNode }) {
  const item = concepts.get(code)
  return (
    <div className="kp-concept">
      <div className="kp-concept-name">
        <kbd>{keyByCode.get(code)?.label}</kbd>{item?.title ?? 'Empty key'}
      </div>
      {item ? <Formula code={code} /> : <p>Choose a concept for this key in the trainer.</p>}
      {children}
      {item && <small><CircleCheck size={14} aria-hidden />Concept stored</small>}
    </div>
  )
}

const labels: Record<string, string> = {
  Space: '', ContextMenu: 'Menu', ScrollLock: 'ScrLk', NumLock: 'Num', NumpadEnter: 'Ent',
  ControlLeft: 'Ctrl', ControlRight: 'Ctrl', MetaLeft: 'Win', MetaRight: 'Win',
}

export function KeyGrid({ children, label, compact = false }: {
  children: ReactNode; label?: string; compact?: boolean
}) {
  function move(e: KeyboardEvent<HTMLDivElement>) {
    if (!(e.target instanceof HTMLButtonElement) || e.ctrlKey || e.metaKey || e.altKey ||
      !['ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown'].includes(e.key)) return
    const list = compact ? letters : keyLayout
    const index = list.findIndex(k => k.code === (e.target as HTMLButtonElement).dataset.code)
    if (index < 0) return
    e.preventDefault()
    e.stopPropagation()
    const current = list[index]
    const sign = ['ArrowLeft', 'ArrowUp'].includes(e.key) ? -1 : 1
    const next = ['ArrowLeft', 'ArrowRight'].includes(e.key)
      ? list[(index + sign + list.length) % list.length]
      : list.filter(key => key.row === current.row + sign)
        .sort((a, b) => Math.abs(a.x + a.width / 2 - current.x - current.width / 2) -
          Math.abs(b.x + b.width / 2 - current.x - current.width / 2))[0]
    if (next) e.currentTarget.querySelector<HTMLButtonElement>('[data-code="' + next.code + '"]')?.focus()
  }
  return (
    <div className="kp-keys" role={label ? 'group' : undefined} aria-label={label}
      onKeyDown={label ? move : undefined} style={{ '--units': units } as CSSProperties}>
      {children}
    </div>
  )
}

export function Board({ active, select, pressed, compact }: {
  active: string; select?: (code: string) => void; pressed?: string; compact?: boolean
}) {
  return (
    <div className="kp-board">
      <div className="kp-leds" aria-hidden><i /><i /><i /></div>
      <KeyGrid label={select ? 'Choose a key with the arrow keys or press a letter' : undefined} compact={compact}>
        {keyLayout.map((key, i) => {
          const label = labels[key.code] ?? key.label
          const letter = key.code.startsWith('Key')
          const props = {
            className: 'kp-cap' + (letter ? ' kp-letter' : ''),
            style: keyStyles[i],
            'data-code': key.code,
            'data-modifier': key.label.length > 1 && !key.code.startsWith('F') && key.code !== 'Space',
            'data-active': active === key.code,
            children: <span data-long={label.length > 1}>{label}</span>,
          }
          return select
            ? <button key={key.code} {...props} type="button" data-down={pressed === key.code}
                aria-label={key.name} aria-pressed={active === key.code} tabIndex={active === key.code ? 0 : -1}
                onClick={() => select(key.code)} onFocus={() => select(key.code)} />
            : <div key={key.code} {...props} />
        })}
      </KeyGrid>
    </div>
  )
}

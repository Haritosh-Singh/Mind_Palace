import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { motion, useInView, useMotionValueEvent, useReducedMotion, useSpring } from 'framer-motion'
import { ArrowRight, Keyboard, Pause, Play } from 'lucide-react'
import { keyByCode, keyLayout, units } from '../../data/keyLayout'
import './keyboards.css'

const examples: Record<string, string> = {
  A: 'Area of a circle', B: 'Binomial theorem', C: 'Coulomb’s law', D: 'Derivative power rule',
  E: 'Euler’s identity', F: 'Force and acceleration', G: 'Gravitation', H: 'Hooke’s law',
  I: 'Integration by parts', J: 'Joule’s law', K: 'Kinetic energy', L: 'Logarithm rules',
  M: 'Momentum', N: 'Newton’s laws', O: 'Ohm’s law', P: 'Probability of a union',
  Q: 'Quadratic formula', R: 'Resistance', S: 'Sine addition', T: 'Tangent rule',
  U: 'Universal gas constant', V: 'Volume of a sphere', W: 'Work and energy',
  X: 'X-intercept', Y: 'Young’s modulus', Z: 'Z-score',
}

const labels: Record<string, string> = {
  Space: '', ContextMenu: 'Menu', Backspace: 'Backspace', CapsLock: 'Caps Lock',
  ScrollLock: 'ScrLk', NumLock: 'Num',
}

function position(key: typeof keyLayout[number]) {
  return {
    '--x': key.x, '--y': key.y, '--w': key.width, '--h': key.height,
    '--compact-x': key.x - 1.5, '--compact-y': key.row - 2,
  } as CSSProperties
}

const letters = keyLayout.filter(key => key.code.startsWith('Key'))
const keyStyles = keyLayout.map(position)

export function Keyboard3D({ paused, onPause }: { paused: boolean; onPause: () => void }) {
  const [active, select] = useState('KeyQ')
  const [down, press] = useState(false)
  const stage = useRef<HTMLDivElement>(null)
  const visible = useInView(stage)
  const reduce = useReducedMotion()
  const tiltX = useSpring(0, { stiffness: 80, damping: 21 })
  const tiltY = useSpring(0, { stiffness: 80, damping: 21 })
  const key = keyByCode.get(active)!
  const [compact, setCompact] = useState(false)
  useEffect(() => {
    const media = matchMedia('(max-width: 639px)')
    const sync = () => setCompact(media.matches)
    sync()
    media.addEventListener('change', sync)
    return () => media.removeEventListener('change', sync)
  }, [])
  const focusCode = compact && !active.startsWith('Key') ? 'KeyQ' : active

  useEffect(() => {
    if (!visible) return
    function handle(event: KeyboardEvent) {
      const target = event.target instanceof Element ? event.target : null
      if (event.isComposing || event.repeat || event.ctrlKey || event.altKey || event.metaKey ||
        event.code === 'Tab' || !keyByCode.has(event.code) || target?.closest('input, textarea, select, [contenteditable]')) return
      if (['Enter', 'Space'].includes(event.code) && target?.closest('button, a')) return
      select(event.code)
      press(true)
    }
    const release = () => press(false)
    window.addEventListener('keydown', handle)
    window.addEventListener('keyup', release)
    window.addEventListener('blur', release)
    return () => {
      window.removeEventListener('keydown', handle)
      window.removeEventListener('keyup', release)
      window.removeEventListener('blur', release)
    }
  }, [visible])

  function alignHint() {
    const root = stage.current
    const cap = root?.querySelector('[aria-pressed="true"]')
    if (!root || !cap) return
    const rect = cap.getBoundingClientRect()
    const box = root.getBoundingClientRect()
    const x = rect.width ? rect.left + rect.width / 2 - box.left : box.width / 2
    root.style.setProperty('--pin-x', `${x}px`)
    root.style.setProperty('--pin-y', `${rect.top - box.top}px`)
  }
  useMotionValueEvent(tiltX, 'change', alignHint)
  useMotionValueEvent(tiltY, 'change', alignHint)
  useLayoutEffect(() => {
    alignHint()
    const observer = new ResizeObserver(alignHint)
    observer.observe(stage.current!)
    return () => observer.disconnect()
  }, [active, paused, reduce])

  return (
    <figure className="kp-demo" aria-label="Interactive keyboard demo">
      <div className="kp-float">
        <div className="kp-stage" ref={stage}
          onPointerMove={e => {
            if (reduce || paused || e.pointerType !== 'mouse') return
            const rect = e.currentTarget.getBoundingClientRect()
            tiltX.set((0.5 - (e.clientY - rect.top) / rect.height) * 8)
            tiltY.set(((e.clientX - rect.left) / rect.width - 0.5) * 8)
          }}
          onPointerLeave={() => { tiltX.set(0); tiltY.set(0); press(false) }}>
          <motion.div className="kp-tilt" style={{ rotateX: tiltX, rotateY: tiltY }}>
            <div className="kp-board" role="group" aria-label="Choose a key, or use left and right arrows to browse" style={{ '--units': units } as CSSProperties}>
              <div className="kp-keys">
                {keyLayout.map((item, index) => (
                  <button key={item.id} type="button" style={keyStyles[index]}
                    className={'kp-cap' + (item.code.startsWith('Key') ? ' kp-letter' : '')}
                    data-code={item.code} data-down={down && active === item.code}
                    tabIndex={focusCode === item.code ? 0 : -1}
                    aria-label={item.name} aria-pressed={active === item.code}
                    onPointerDown={() => { select(item.code); press(true) }}
                    onPointerUp={() => press(false)} onPointerCancel={() => press(false)}
                    onClick={() => select(item.code)}
                    onKeyDown={event => {
                      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
                      event.preventDefault()
                      event.stopPropagation()
                      const list = compact ? letters : keyLayout
                      const next = list[(list.indexOf(item) + (event.key === 'ArrowLeft' ? -1 : 1) + list.length) % list.length]
                      select(next.code)
                      stage.current?.querySelector<HTMLButtonElement>(`[data-code="${next.code}"]`)?.focus()
                    }}>
                    <span data-long={item.label.length > 1}>{labels[item.code] ?? item.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </motion.div>
          <div className="kp-tooltip" role="status" aria-atomic="true">
            <kbd>{key.label}</kbd><ArrowRight size={15} aria-hidden />{examples[key.label] ?? 'Your own concept'}
          </div>
          <div className="kp-leader" aria-hidden />
        </div>
      </div>
      <figcaption className="flex items-center justify-center gap-2">
        <Keyboard size={18} aria-hidden />
        <span className="hidden sm:inline">Press any key to try it</span>
        <span className="sm:hidden">Tap a key to try it</span>
        <button className="kp-pause" type="button" aria-label={paused ? 'Resume animations' : 'Pause animations'} onClick={onPause}>
          {paused ? <Play size={14} /> : <Pause size={14} />}
        </button>
      </figcaption>
    </figure>
  )
}

const heat = [1, 2, 3, 4, 2, 0, 1, 2, 0, 4, 3, 2, 1, 0, 1, 2, 3, 4, 4, 1, 2, 0, 1]

export function FlatKeyboard({ sequence = false }: { sequence?: boolean }) {
  const ref = useRef<HTMLDivElement>(null)
  const inView = useInView(ref, { amount: 0.5 })
  const keys = sequence ? letters : keyLayout
  return (
    <div ref={ref} className={'kp-flat ' + (sequence ? 'kp-sequence' : 'kp-heat')} aria-hidden="true" data-running={inView}>
      <div className="kp-keys" style={{ '--units': units } as CSSProperties}>
        {keys.map((key, i) => (
          <span key={key.id} className={'kp-flat-key' + (key.code.startsWith('Key') ? ' kp-letter' : '')}
            style={{ ...position(key), animationDelay: `${i}s` }}
            data-heat={sequence ? undefined : heat[i % heat.length]}>
            {key.label.length === 1 ? key.label : ''}
          </span>
        ))}
      </div>
    </div>
  )
}

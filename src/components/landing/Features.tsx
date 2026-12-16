import { useRef, useState, type CSSProperties } from 'react'
import { motion, useInView } from 'framer-motion'
import { ArrowRight, Check, TimerReset } from 'lucide-react'
import { keyByCode, keyLayout, units } from '../../data/keyLayout'
import { mathematics } from '../../data/starter'
import { concepts, keyStyles, useDemoKey, useMedia } from './demo'
import { Formula, KeyGrid, Parabola } from './KeyVisuals'
import { Reveal } from './Sections'
import './features.css'

const levels = ['Empty', 'Learning', 'Review due', 'Mastered']
const markers = ['–', '•', '!', '✓']

function mastery(code: string) {
  if (!concepts.has(code)) return 0
  const lesson = mathematics.find(item => item.code === code)
  if (lesson) return { Learning: 1, 'Needs practice': 2, Mastered: 3 }[lesson.status]
  return 1 + code.charCodeAt(3) % 3
}

function HeatKeys({ mini = false }: { mini?: boolean }) {
  const [code, choose] = useState('KeyQ')
  const compact = useMedia('(max-width: 639px)')
  const selected = compact && !code.startsWith('Key') ? 'KeyQ' : code
  const ref = useRef<HTMLDivElement>(null)
  const running = useInView(ref, { once: true, amount: .3 })
  const key = keyByCode.get(selected)!
  const pin = ((key.x + key.width / 2) / units) * 100 + 'cqw'
  return (
    <div ref={ref} className={mini ? 'kp-miniheat' : 'kp-heat'} data-running={running} aria-hidden={mini || undefined}>
      {!mini && (
        <div className="kp-readout" role="status" aria-atomic="true" style={{ '--pin': pin } as CSSProperties}>
          <kbd>{key.name}</kbd>
          <span>{concepts.get(selected)?.title ?? 'No concept assigned'}</span>
          <span>{levels[mastery(selected)]}</span>
        </div>
      )}
      <KeyGrid label={mini ? undefined : 'Sample key mastery. Use the arrow keys to explore.'} compact={compact}>
        {keyLayout.map((key, i) => {
          const status = mastery(key.code)
          const props = {
            className: 'kp-tile' + (key.code.startsWith('Key') ? ' kp-letter' : ''),
            'data-level': status,
            'data-code': key.code,
            style: { ...keyStyles[i], '--delay': (key.x * 28 + key.y * 28) + 'ms' } as CSSProperties,
          }
          if (mini) return <span key={key.code} {...props} />
          return (
            <button key={key.code} {...props}
              aria-label={[key.name, concepts.get(key.code)?.title, levels[status]].filter(Boolean).join(', ')}
              tabIndex={selected === key.code ? 0 : -1} aria-pressed={selected === key.code}
              onPointerEnter={e => { if (e.pointerType === 'mouse') choose(key.code) }}
              onClick={() => choose(key.code)} onFocus={() => choose(key.code)}>
              <span data-long={key.label.length > 1}>{key.label}</span>
              {status > 0 && <b>{markers[status]}</b>}
            </button>
          )
        })}
      </KeyGrid>
    </div>
  )
}

function Sync() {
  const ref = useRef<HTMLDivElement>(null)
  const {code, pressed, select} = useDemoKey(ref)
  const next = code === 'KeyQ' ? 'KeyA' : 'KeyQ'
  return (
    <div className="kp-sync" ref={ref}>
      <button data-down={pressed === code} onClick={() => select(next)} aria-label="Simulate a key press">
        {keyByCode.get(code)!.label}
      </button>
      <ArrowRight size={22} aria-hidden />
      <kbd key={code}>{keyByCode.get(code)!.label}</kbd>
    </div>
  )
}

function Revision() {
  const [index, change] = useState(0)
  const cards = ['KeyQ', 'KeyA', 'KeyE']
  const code = cards[index]
  return (
    <div className="kp-revision">
      <motion.div key={code} className="kp-reveal" initial={{ y: 8, opacity: 0 }} animate={{ y: 0, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 240, damping: 20 }} aria-live="polite">
        <small><TimerReset size={16} />{['Review due', 'Ready for revision', 'Key mastered'][index]}</small>
        <strong>{concepts.get(code)!.title}</strong>
        <Formula code={code} />
      </motion.div>
      <button onClick={() => change((index + 1) % cards.length)}>Next key <ArrowRight size={15} /></button>
    </div>
  )
}

function MiniKeyboard() {
  const [code, choose] = useState('KeyQ')
  return (
    <div className="kp-mini">
      <KeyGrid label="Explore sample concepts with the arrow keys" compact>
        {['QWERTYUIOP','ASDFGHJKL','ZXCVBNM'].map(row =>
          <div key={row}>{[...row].map(letter =>
            <button key={letter} data-code={'Key' + letter} aria-pressed={code === 'Key' + letter}
              tabIndex={code === 'Key' + letter ? 0 : -1} onFocus={() => choose('Key' + letter)}
              onClick={() => choose('Key' + letter)}>
              {letter}
            </button>)}
          </div>)}
      </KeyGrid>
      <small role="status"><Check size={15} />{concepts.get(code)!.title}</small>
    </div>
  )
}

const features = [
  { title: 'Interactive keyboard', text: 'Try a letter to see what it holds.', visual: <MiniKeyboard /> },
  { title: 'Key rooms', text: 'Keep a formula, a diagram and your own explanation together.', visual:
    <div className="kp-room">
      <div><strong>Q · Quadratic formula</strong><Formula /></div>
      <Parabola />
      <small>I picture Q sitting where the curve crosses the axis.</small>
    </div> },
  { title: 'Quizzes and spaced repetition', text: 'Test yourself and revisit each key when it’s due.', visual: <Revision /> },
  { title: 'Progress heatmap', text: 'Spot the keys that need another pass.', visual: <HeatKeys mini /> },
  { title: 'Physical keyboard sync', text: 'Press a key or tap the example to see its match.', visual: <Sync /> },
  { title: 'Printable cheat sheet', text: 'Take your key associations offline for revision.', visual:
    <div className="kp-print" aria-hidden>
      <strong>Mathematics</strong>
      {mathematics.slice(0, 5).map(item => <div key={item.code}><b>{item.label}</b>{item.title}</div>)}
    </div> },
]

export function Features() {
  return (
    <section id="features" className="kp-section" aria-labelledby="features-title">
      <div className="kp-wrap">
        <div className="kp-label">Features</div>
        <h2 id="features-title">Build, practise, recall.</h2>
        <div className="kp-bento">
          {features.map(({title, visual, text}, i) =>
            <Reveal key={title} index={i % 2}>
              <article>
                <h3>{title}</h3><p>{text}</p>
                <div className="kp-sample">{visual}</div>
              </article>
            </Reveal>)}
        </div>
      </div>
    </section>
  )
}

export function HeatmapPreview() {
  return (
    <section id="heatmap" className="kp-section" aria-labelledby="heatmap-title">
      <div className="kp-wrap kp-progress">
        <div className="kp-label">Progress heatmap</div>
        <h2 id="heatmap-title">See what sticks.</h2>
        <p>Select a key to explore this example. Look for an exclamation mark to find a concept due for review.</p>
        <HeatKeys />
        <ul className="kp-guide">{levels.map((level, i) =>
          <li key={level}><b data-level={i}>{markers[i]}</b>{level}</li>)}</ul>
      </div>
    </section>
  )
}

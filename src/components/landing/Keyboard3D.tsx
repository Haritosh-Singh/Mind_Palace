import { useLayoutEffect, useRef } from 'react'
import { motion, useMotionValueEvent, useSpring } from 'framer-motion'
import { Keyboard, Pause, Play } from 'lucide-react'
import { Board, Concept } from './KeyVisuals'
import { useDemoKey, useMedia } from './demo'
import './keyboards.css'

export function Keyboard3D({ paused, onPause }: { paused: boolean; onPause: () => void }) {
  const stage = useRef<HTMLDivElement>(null)
  const compact = useMedia('(max-width: 639px)')
  const {code, select, pressed} = useDemoKey(stage, compact)
  const tiltX = useSpring(0, { stiffness: 110, damping: 22 })
  const tiltY = useSpring(0, { stiffness: 110, damping: 22 })

  // Measure in the same floating layer so the line follows both perspective and key travel.
  function alignHint() {
    const root = stage.current
    const cap = root?.querySelector('[aria-pressed="true"]')
    if (!root || !cap) return
    const rect = cap.getBoundingClientRect()
    const box = root.getBoundingClientRect()
    root.style.setProperty('--pin-x', (rect.left + rect.width / 2 - box.left) + 'px')
    root.style.setProperty('--pin-y', (rect.top - box.top + 2) + 'px')
  }
  useMotionValueEvent(tiltX, 'change', alignHint)
  useMotionValueEvent(tiltY, 'change', alignHint)
  useLayoutEffect(() => {
    alignHint()
    const observer = new ResizeObserver(alignHint)
    observer.observe(stage.current!)
    return () => observer.disconnect()
  }, [code, compact, paused])

  return (
    <figure className="kp-demo" aria-label="Interactive keyboard demo">
      <div className="kp-stage kp-float" ref={stage} onTransitionEnd={alignHint}
        onPointerMove={e => {
          if (compact || paused || e.pointerType !== 'mouse') return
          const rect = e.currentTarget.getBoundingClientRect()
          tiltX.set((0.5 - (e.clientY - rect.top) / rect.height) * 7)
          tiltY.set(((e.clientX - rect.left) / rect.width - 0.5) * 7)
        }}
        onPointerLeave={() => { tiltX.set(0); tiltY.set(0) }}>
        <motion.div className="kp-tilt" style={paused || compact ? {} : { rotateX: tiltX, rotateY: tiltY }}>
          <Board active={code} pressed={pressed} select={select} compact={compact} />
        </motion.div>
        <div className="kp-leader" aria-hidden />
        <div className="kp-tooltip" role="status" aria-atomic="true">
          <motion.div key={code} initial={paused ? false : { opacity: 0, y: 6, scale: .97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ type: 'spring', stiffness: 320, damping: 26 }}>
            <Concept code={code} />
          </motion.div>
        </div>
      </div>
      <figcaption className="flex items-center justify-center">
        <Keyboard size={18} aria-hidden />
        <span>{compact ? 'Tap a key to try it' : 'Press any key to try it'}</span>
        <button className="kp-pause" type="button" aria-label={paused ? 'Enable animations' : 'Pause animations'} onClick={onPause}>
          {paused ? <><Play size={14} />Enable animations</> : <Pause size={14} />}
        </button>
      </figcaption>
    </figure>
  )
}

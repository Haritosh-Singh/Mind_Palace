import { memo, useRef, useState } from 'react'
import { motion, useMotionValueEvent, useScroll, useSpring, useTransform, type MotionStyle } from 'framer-motion'
import { ArrowDown } from 'lucide-react'
import { Board, Concept, Formula, Parabola } from './KeyVisuals'
import { useMedia } from './demo'
import './story.css'

const steps = [
  ['Pick a key.', 'Find Q, just to the right of Tab.'],
  ['Give it a meaning.', 'Q is the first letter of “quadratic”. That’s your cue.'],
  ['Turn a key into knowledge.', 'Store the quadratic formula on Q.'],
  ['Make it memorable.', 'Picture a parabola. Its crossings on the x-axis are the two roots in this example.'],
  ['104 keys. Endless connections.', 'Try A for area, E for Euler and P for probability.'],
]

const StoryBoard = memo(function StoryBoard() {
  return <Board active="KeyQ" />
})

function Summary({ visible = false }: { visible?: boolean }) {
  return (
    <div className={visible ? 'kp-summary kp-wrap' : 'sr-only'}>
      <h2>From Q to quadratic</h2>
      <ol>
        {steps.map(([title, text], i) => (
          <li key={title}>
            <h3>{title}</h3><p>{text}</p>
            {i === 2 && <Formula />}
            {i === 3 && <Parabola />}
          </li>
        ))}
      </ol>
    </div>
  )
}

function Sequence() {
  const container = useRef<HTMLDivElement>(null)
  const portrait = useMedia('(max-width: 700px)')
  const { scrollYProgress } = useScroll({ target: container, offset: ['start start', 'end end'] })
  const progress = useSpring(scrollYProgress, { stiffness: 240, damping: 32, mass: .45, skipInitialAnimation: true })
  const [step, setStep] = useState(0)
  const stage = useTransform(progress, value => Math.min(4, Math.floor(Math.max(0, value) * 5)))
  useMotionValueEvent(stage, 'change', setStep)

  // Anchor the zoom on Q (10% across the board) and move it next to the formula.
  const rotateX = useTransform(progress, [0, .18], [34, 0])
  const rotateZ = useTransform(progress, [0, .18], [-10, 0])
  const zoom = useTransform(progress, [.18, .36, .78, .91], [0, 1, 1, 0])
  const scale = useTransform(zoom, [0, 1], [1, 2.65])
  const x = useTransform(progress, [.18, .34, .39, .48, .78, .91], ['0%', '40%', '40%', '15%', '15%', '0%'])
  const centered = useTransform(zoom, [0, 1], ['0%', '40%'])
  const lift = useTransform(progress, [.38, .48, .78, .91], ['0%', '-27%', '-27%', '0%'])
  const dim = useTransform(zoom, [0, 1], [1, .135])
  const wire = useTransform(progress, [.4, .49, .77, .81], [0, 1, 1, 0])
  const graph = useTransform(progress, [.6, .74, .79, .81], [0, 1, 1, 0])
  const card = useTransform(progress, [.44, .5, .77, .81], [0, 1, 1, 0])
  const cardY = useTransform(card, [0, 1], [16, 0])
  const graphHeight = useTransform(progress, [.57, .63, .78, .81], ['0fr', '1fr', '1fr', '0fr'])
  const initials = useTransform(progress, [.87, .98], [0, 1])
  const wave = useTransform(progress, [.82, .97], [0, 3])

  return (
    <div className="kp-track" ref={container} aria-hidden="true">
      <div className="kp-sticky" data-step={step}>
        <div className="kp-story-title">
          <div className="kp-label">0{step + 1} / 05</div>
          <motion.h2 key={step} initial={{ opacity: 0, y: 7 }} animate={{ opacity: 1, y: 0 }}
            transition={{ duration: .24 }}>{steps[step][0]}</motion.h2>
          <p>{steps[step][1]}</p>
        </div>
        <div className="kp-story-view">
          <div className="kp-camera-window">
            <motion.div className="kp-rig" style={{ y: portrait ? lift : 0 }}>
              <motion.div className="kp-camera" style={{
                scale, rotateX, rotateZ, x: portrait ? centered : x, '--dim': dim, '--wave': wave,
              } as MotionStyle}>
                <StoryBoard />
              </motion.div>
            </motion.div>
          </div>
          <motion.div className="kp-story-wire" style={portrait
            ? { scaleY: wire, opacity: wire } : { scaleX: wire, opacity: wire }} />
          <motion.div className="kp-memory" style={{ opacity: card, y: cardY }}>
            <Concept code="KeyQ">
              <motion.div className="kp-plot" style={{ gridTemplateRows: graphHeight }}>
                <div><Parabola progress={graph} /></div>
              </motion.div>
            </Concept>
          </motion.div>
          <motion.div className="kp-associations" style={{ opacity: initials }}>
            <span className="kp-toast"><kbd>A</kbd>Area of a circle</span>
            <span className="kp-toast"><kbd>E</kbd>Euler’s identity</span>
            <span className="kp-toast"><kbd>P</kbd>Probability</span>
          </motion.div>
        </div>
        <div className="kp-meter">
          {steps.map(([title], i) => <i key={title} data-lit={step >= i} />)}
        </div>
      </div>
    </div>
  )
}

export function ScrollStory({ paused }: { paused: boolean }) {
  const simple = useMedia('(max-height: 600px), (max-width: 700px) and (max-height: 679px)')
  return (
    <section id="demo" className="kp-story" aria-label="How a key becomes a memory cue">
      {simple || paused ? (
        <div className="kp-story-static">
          <div className="kp-wrap" aria-hidden><StoryBoard /></div>
          <Summary visible />
        </div>
      ) : (
        <>
          <a href="#how-it-works" className="kp-skip">Skip demo <ArrowDown size={15} /></a>
          <Summary />
          <Sequence />
        </>
      )}
    </section>
  )
}
